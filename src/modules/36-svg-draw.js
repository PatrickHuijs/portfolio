/* SVG DRAW. Hooks: [data-svg-draw="wrapper"] around cards whose visual is an SVG image (img with an .svg src, set in Webflow as usual). Each SVG is fetched and placed inline, then fades in (the card's gradient box stays) while it draws itself left to right once its card has finished arriving (its [data-scroll-stagger="item"] is fully faded in) and 90% of the graph is on screen (70% on mobile); graphs that are ready at the same moment start 0.2s apart (not on mobile): lines draw, ticks and labels fade in, dots pop (lowest first), dashed lines, hatching and gradient fills wipe in just behind the lines (hatching inside circles waits until the circles are drawn). Plays again after the card has left the screen downwards. Optional on the wrapper: [data-svg-draw-duration] = sweep length in seconds (default 1.4). Without GSAP, with reduced motion or if the fetch fails, the image stays as it is */
(function () {
  var config = {
    sweep: 1.4,       // seconds for the draw to cross the whole graph
    loop: 1.6,        // seconds to draw a closed shape (circle); the circles graph plays slower on purpose
    lineMin: 0.3,     // shortest line draw
    areaLag: 0.3,     // hatching and fills follow the lines by this much
    rise: 0.35,       // extra delay for dots and labels higher up in the graph
    pop: 0.45,
    boxFade: 1.6,     // the graph fades in over this time as it starts (the box and its gradient stay visible)
    fade: 0.45,
    arrived: 0.97,    // card opacity at which the card counts as arrived
    inView: 0.9,      // part of the graph that must be on screen before it starts
    gap: 0.2,         // graphs in one wrapper that are ready together start this many seconds apart
    ease: 'power1.out'
  };

  // Mobile (cards stacked): each graph starts on its own as it scrolls up, a bit earlier and with a shorter box fade
  var mobile = {
    query: '(max-width: 767px)',
    inView: 0.7,
    boxFade: 1.2,
    gap: 0
  };

  function setting(name) {
    return window.matchMedia(mobile.query).matches && name in mobile ? mobile[name] : config[name];
  }

  var uid = 0;
  var SHAPES = 'path,rect,circle,ellipse,line,polyline,polygon';

  function prefixIds(text, prefix) {
    return text
      .replace(/\bid="([^"]+)"/g, 'id="' + prefix + '$1"')
      .replace(/url\(#([^)]+)\)/g, 'url(#' + prefix + '$1)')
      .replace(/href="#([^"]+)"/g, 'href="#' + prefix + '$1"');
  }

  function inlineSvg(img, text) {
    var holder = document.createElement('div');
    holder.innerHTML = prefixIds(text, 'sd' + (++uid) + '-');
    var svg = holder.querySelector('svg');
    if (!svg) return null;
    if (!svg.getAttribute('viewBox')) {
      svg.setAttribute('viewBox', '0 0 ' + (parseFloat(svg.getAttribute('width')) || 100) + ' ' + (parseFloat(svg.getAttribute('height')) || 100));
    }
    svg.removeAttribute('width');
    svg.removeAttribute('height');
    if (img.getAttribute('class')) svg.setAttribute('class', img.getAttribute('class'));
    if (img.getAttribute('style')) svg.setAttribute('style', img.getAttribute('style'));
    var alt = (img.getAttribute('alt') || '').trim();
    if (alt) {
      svg.setAttribute('role', 'img');
      svg.setAttribute('aria-label', alt);
    } else {
      svg.setAttribute('aria-hidden', 'true');
    }
    svg.setAttribute('focusable', 'false');
    img.parentNode.replaceChild(svg, img);
    return svg;
  }

  function hidden(el) {
    return !!el.closest('defs, mask, clipPath, pattern, symbol, marker');
  }

  function attr(el, name) {
    var v = (el.getAttribute(name) || '').trim();
    return v === 'none' ? '' : v;
  }

  function box(el) {
    try { return el.getBBox(); } catch (e) { return { x: 0, y: 0, width: 0, height: 0 }; }
  }

  function intersect(a, b) {
    var x = Math.max(a.x, b.x), y = Math.max(a.y, b.y);
    var r = Math.min(a.x + a.width, b.x + b.width), btm = Math.min(a.y + a.height, b.y + b.height);
    return { x: x, y: y, width: Math.max(0, r - x), height: Math.max(0, btm - y) };
  }

  // Visible part of a masked group: its own box cut by every mask in it
  function maskedBox(svg, g, vb) {
    var result = intersect(box(g), vb);
    [g].concat([].slice.call(g.querySelectorAll('[mask]'))).forEach(function (el) {
      var m = /url\(#([^)]+)\)/.exec(el.getAttribute('mask') || '');
      var mask = m && svg.querySelector('[id="' + m[1] + '"]');
      if (!mask) return;
      [].slice.call(mask.querySelectorAll(SHAPES)).forEach(function (shape) {
        result = intersect(result, box(shape));
      });
    });
    return result;
  }

  // Wrap an element in a group with its own clip rect, so it can wipe in from the left
  function addWipe(svg, el, area, vb) {
    var ns = 'http://www.w3.org/2000/svg';
    var defs = svg.querySelector('defs') || svg.insertBefore(document.createElementNS(ns, 'defs'), svg.firstChild);
    var id = 'sd' + (++uid) + '-wipe';
    var clip = document.createElementNS(ns, 'clipPath');
    clip.setAttribute('id', id);
    clip.setAttribute('clipPathUnits', 'userSpaceOnUse');
    var rect = document.createElementNS(ns, 'rect');
    rect.setAttribute('x', area.x);
    rect.setAttribute('y', vb.y - vb.height);
    rect.setAttribute('width', 0);
    rect.setAttribute('height', vb.height * 3);
    clip.appendChild(rect);
    defs.appendChild(clip);
    var g = document.createElementNS(ns, 'g');
    g.setAttribute('clip-path', 'url(#' + id + ')');
    el.parentNode.insertBefore(g, el);
    g.appendChild(el);
    return rect;
  }

  function build(svg, sweep) {
    var vbv = svg.viewBox.baseVal;
    var vb = { x: vbv.x, y: vbv.y, width: vbv.width, height: vbv.height };
    var tl = gsap.timeline({ paused: true });
    var at = function (x) { return Math.max(0, Math.min(1, (x - vb.x) / vb.width)) * sweep; };
    var lift = function (bb) { return (vb.y + vb.height - (bb.y + bb.height)) / vb.height * config.rise; };

    var wipes = [];
    var loops = [];
    var masked = [].slice.call(svg.querySelectorAll('[mask]')).filter(function (el) {
      return !hidden(el) && !el.parentNode.closest('[mask]');
    });
    masked.forEach(function (g) { wipes.push({ el: g, area: maskedBox(svg, g, vb), lag: config.areaLag }); });

    [].slice.call(svg.querySelectorAll(SHAPES)).forEach(function (el) {
      if (hidden(el) || el.closest('[mask]')) return;
      var fill = attr(el, 'fill');
      var stroke = attr(el, 'stroke');
      var bb = box(el);
      if (fill.indexOf('url(') === 0 || stroke.indexOf('url(') === 0) {
        wipes.push({ el: el, area: intersect(bb, vb), lag: config.areaLag });
        return;
      }
      if (stroke && !fill) {
        var d = el.getAttribute('d') || '';
        var parts = el.tagName.toLowerCase() === 'path' ? (d.match(/m/gi) || []).length : 1;
        if (Math.max(bb.width, bb.height) < 14) {
          tl.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.3, ease: 'none' }, at(bb.x + bb.width / 2));
        } else if (parts > 1) {
          wipes.push({ el: el, area: intersect(bb, vb), lag: 0 });
        } else {
          var len = el.getTotalLength ? el.getTotalLength() : 0;
          if (!len) return;
          var closed = /z\s*$/i.test(d) || el.tagName.toLowerCase() === 'circle';
          var start = at(bb.x);
          var dur = closed ? config.loop : Math.max(config.lineMin, at(bb.x + bb.width) - start);
          if (closed) loops.push({ box: bb, end: start + dur });
          tl.fromTo(el,
            { strokeDasharray: len + ' ' + len, strokeDashoffset: len },
            { strokeDashoffset: 0, duration: dur, ease: closed ? 'power2.inOut' : 'none' },
            start);
        }
        return;
      }
      if (fill) {
        if (bb.width <= 12 && bb.height <= 12) {
          tl.fromTo(el,
            { scale: 0, transformOrigin: '50% 50%' },
            { scale: 1, duration: config.pop, ease: 'back.out(2.2)' },
            at(bb.x + bb.width / 2) + lift(bb));
        } else {
          tl.fromTo(el,
            { opacity: 0, y: 4 },
            { opacity: 1, y: 0, duration: config.fade, ease: 'power2.out' },
            at(bb.x) + lift(bb) + 0.15);
        }
      }
    });

    wipes.forEach(function (w) {
      if (!w.area.width) return;
      var rect = addWipe(svg, w.el, w.area, vb);
      var start = at(w.area.x) + w.lag;
      // Hatching inside closed shapes waits until those shapes are almost drawn
      if (w.lag) loops.forEach(function (l) {
        if (intersect(l.box, w.area).width > 0) start = Math.max(start, l.end - 0.25);
      });
      var dur = Math.max(0.2, at(w.area.x + w.area.width) - at(w.area.x));
      tl.fromTo(rect, { attr: { width: 0 } }, { attr: { width: w.area.width + 1 }, duration: dur, ease: 'none' }, start);
    });

    // Start with the first thing that moves, so every graph begins the moment its card lands
    var first = Infinity;
    tl.getChildren(false).forEach(function (c) { first = Math.min(first, c.startTime()); });
    if (first > 0 && first < Infinity) tl.shiftChildren(-first);

    tl.progress(0);
    return tl;
  }

  function setup(img, sweep, group) {
    var visual = img.parentNode;
    var item = img.closest('[data-scroll-stagger="item" i]');
    var tl = null;
    var graph = null; // the inline SVG: only the graph fades, the box and its gradient stay
    var player = null;
    var played = false;
    var watching = false;

    function opacityOk() {
      return !item || parseFloat(gsap.getProperty(item, 'opacity')) >= config.arrived;
    }

    function play() {
      if (!tl || played) return;
      played = true;
      if (player) player.kill();
      var now = gsap.ticker.time;
      var delay = Math.max(0, group.last + setting('gap') - now);
      group.last = now + delay;
      player = gsap.timeline({ delay: delay })
        .fromTo(graph, { opacity: 0 }, { opacity: 1, duration: setting('boxFade'), ease: 'power1.out' }, 0)
        .to(tl, { progress: 1, duration: tl.duration(), ease: config.ease }, 0);
    }

    function reset() {
      if (!tl) return;
      played = false;
      if (player) player.kill();
      tl.progress(0);
      gsap.set(graph, { opacity: 0 });
    }

    function check() {
      if (!tl) return;
      if (played) {
        if (item && parseFloat(gsap.getProperty(item, 'opacity')) < 0.05) reset();
        return;
      }
      var r = visual.getBoundingClientRect();
      var onScreen = Math.min(r.bottom, window.innerHeight) - Math.max(r.top, 0);
      if (opacityOk() && onScreen >= Math.min(r.height, window.innerHeight) * setting('inView')) play();
    }

    function watch(on) {
      if (on === watching) return;
      watching = on;
      if (on) gsap.ticker.add(check); else gsap.ticker.remove(check);
    }

    ScrollTrigger.create({
      trigger: visual,
      start: 'top bottom',
      end: 'bottom top',
      onToggle: function (self) { watch(self.isActive); },
      onLeaveBack: reset
    });

    fetch(img.getAttribute('src') || img.currentSrc)
      .then(function (r) { return r.ok ? r.text() : Promise.reject(); })
      .then(function (text) {
        var svg = inlineSvg(img, text);
        if (!svg) return;
        tl = build(svg, sweep);
        graph = svg;
        gsap.set(graph, { opacity: 0 });
        check();
      })
      .catch(function () {});
  }

  function init() {
    if (!window.gsap || !window.ScrollTrigger || !window.fetch) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    gsap.registerPlugin(ScrollTrigger);

    gsap.utils.toArray('[data-svg-draw="wrapper" i]').forEach(function (wrapper) {
      var sweep = parseFloat(wrapper.getAttribute('data-svg-draw-duration'));
      if (isNaN(sweep) || sweep <= 0) sweep = config.sweep;
      var group = { last: -Infinity };
      [].slice.call(wrapper.querySelectorAll('img')).forEach(function (img) {
        var src = (img.getAttribute('src') || img.currentSrc || '').split('?')[0];
        if (/\.svg$/i.test(src)) setup(img, sweep, group);
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
