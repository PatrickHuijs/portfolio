/* SVG VISUALS: full website screens exported from Figma as SVG (e.g. the Altura case) that play like the How it works visuals. Hook: [data-svg-visual] on an Image element with an .svg asset. Shortly before it scrolls into view the SVG is fetched and placed inline; each [data-how-part] group inside it plays once when that part of the screen is in view. Hooks inside the SVG file: [data-how-anim] = "rise" | "card" | "item" | "check" | "pop" | "line" | "fade" | "cursor" | "grow" | "wipe" | "press", [data-how-at] = start in seconds within its part, [data-how-time] = draw time of a line, wipe (text that writes itself from left to right) or grow, [data-how-dir] = "down" for a wipe from top to bottom, [data-how-x] / [data-how-y] = where a cursor comes from, in SVG units, [data-how-side] = side the cursor comes from (-1 left, 1 right), [data-how-axis] = "x" | "y" | "both" and [data-how-origin] = "x y" in SVG units for grow (chart bars, areas and radars that grow from their axis). The SVG markup is the end state. Without GSAP, with reduced motion or if the fetch fails, the image stays as it is */
(function () {
  var config = {
    start: 'top 75%',
    startMobile: 'top 85%', // below 768px the screens are small, so they are in view sooner
    mobile: 767,
    preload: '100% 0px', // fetch when the image is one screen away
    rise: { y: 36, duration: 0.8, ease: 'power3.out' }, // y in SVG units (the screens are 2500 wide)
    card: { y: 34, scale: 0.96, duration: 0.7, ease: 'power3.out' },
    item: { opacity: 0.35, duration: 0.45, ease: 'power1.out' },
    check: { scale: 0.4, duration: 0.45, ease: 'back.out(2)' },
    pop: { scale: 0.6, duration: 0.5, ease: 'back.out(2)' },
    line: { duration: 0.8, ease: 'power2.inOut' },
    fade: { duration: 0.6, ease: 'power1.out' },
    grow: { duration: 1, ease: 'power3.out' },
    wipe: { duration: 0.7, ease: 'none' },
    press: { scale: 0.93, duration: 0.14, ease: 'power2.inOut' },
    cursor: { x: 120, y: 40, duration: 1.1, ease: 'power3.inOut' }
  };
  var uid = 0;

  function number(el, name, fallback) {
    var value = parseFloat(el.getAttribute(name));
    return isNaN(value) ? fallback : value;
  }

  // Unique ids per SVG, so gradients and clips of two visuals never mix
  function inline(img, text) {
    var prefix = 'sv' + (++uid) + '-';
    var holder = document.createElement('div');
    holder.innerHTML = text
      .replace(/\bid="([^"]+)"/g, 'id="' + prefix + '$1"')
      .replace(/url\(#([^)]+)\)/g, 'url(#' + prefix + '$1)');
    var svg = holder.querySelector('svg');
    if (!svg) return null;
    if (!svg.getAttribute('viewBox')) {
      svg.setAttribute('viewBox', '0 0 ' + svg.getAttribute('width') + ' ' + svg.getAttribute('height'));
    }
    svg.removeAttribute('width');
    svg.removeAttribute('height');
    svg.setAttribute('class', img.getAttribute('class') || '');
    svg.setAttribute('focusable', 'false');
    var alt = (img.getAttribute('alt') || '').trim();
    if (alt) {
      svg.setAttribute('role', 'img');
      svg.setAttribute('aria-label', alt);
    } else {
      svg.setAttribute('aria-hidden', 'true');
    }
    return svg;
  }

  function add(tl, el) {
    var type = (el.getAttribute('data-how-anim') || '').trim().toLowerCase();
    var c = config[type];
    if (!c || typeof c !== 'object') return;
    var at = Math.max(0, number(el, 'data-how-at', 0));
    var from = { opacity: 0 };
    var to = { opacity: 1, duration: c.duration, ease: c.ease, clearProps: 'transform,opacity' };

    if (type === 'press') {
      tl.to(el, { scale: c.scale, duration: c.duration, ease: c.ease, transformOrigin: '50% 50%', yoyo: true, repeat: 1, clearProps: 'transform' }, at);
      return;
    }
    if (type === 'wipe') {
      var down = (el.getAttribute('data-how-dir') || '').trim().toLowerCase() === 'down';
      from = { clipPath: down ? 'inset(-2% -20% 103% -20%)' : 'inset(-20% 103% -20% -2%)' };
      to = {
        clipPath: down ? 'inset(-2% -20% -2% -20%)' : 'inset(-20% -2% -20% -2%)',
        duration: number(el, 'data-how-time', c.duration),
        ease: c.ease,
        clearProps: 'clipPath'
      };
    } else if (type === 'line') {
      var length = el.getTotalLength ? Math.ceil(el.getTotalLength()) : 0;
      if (!length) return;
      from = { strokeDasharray: length + ' ' + length, strokeDashoffset: length };
      to = {
        strokeDashoffset: 0,
        duration: number(el, 'data-how-time', c.duration),
        ease: c.ease,
        clearProps: 'strokeDasharray,strokeDashoffset'
      };
    } else if (type === 'item') {
      from.opacity = c.opacity;
    } else if (type === 'grow') {
      var axis = (el.getAttribute('data-how-axis') || 'both').trim().toLowerCase();
      var origin = (el.getAttribute('data-how-origin') || '').trim();
      from = {};
      if (axis !== 'y') { from.scaleX = 0; to.scaleX = 1; }
      if (axis !== 'x') { from.scaleY = 0; to.scaleY = 1; }
      to.duration = number(el, 'data-how-time', c.duration);
      if (origin) from.svgOrigin = origin; else from.transformOrigin = '50% 50%';
      delete to.opacity;
    } else if (type === 'cursor') {
      from.x = number(el, 'data-how-x', c.x * number(el, 'data-how-side', 1));
      from.y = number(el, 'data-how-y', c.y);
      to.x = 0;
      to.y = 0;
    } else {
      if (c.y) { from.y = c.y; to.y = 0; }
      if (c.scale) {
        from.scale = c.scale;
        from.transformOrigin = '50% 50%';
        to.scale = 1;
      }
    }
    tl.fromTo(el, from, to, at);
  }

  function animate(svg) {
    svg.querySelectorAll('[data-how-part]').forEach(function (part) {
      var tl = gsap.timeline({
        scrollTrigger: {
          trigger: part,
          start: function () { return window.innerWidth <= config.mobile ? config.startMobile : config.start; },
          toggleActions: 'play none none none'
        }
      });
      part.querySelectorAll('[data-how-anim]').forEach(function (el) { add(tl, el); });
    });
  }

  function load(img) {
    fetch(img.currentSrc || img.src)
      .then(function (response) { return response.ok ? response.text() : Promise.reject(); })
      .then(function (text) {
        var svg = inline(img, text);
        if (!svg || !img.parentNode) return;
        img.parentNode.replaceChild(svg, img);
        animate(svg);
      })
      .catch(function () {});
  }

  function init() {
    if (!window.gsap || !window.ScrollTrigger || !window.fetch || !window.IntersectionObserver) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var images = Array.prototype.slice.call(document.querySelectorAll('img[data-svg-visual]')).filter(function (img) {
      return /\.svg(\?|$)/i.test(img.getAttribute('src') || '');
    });
    if (!images.length) return;
    gsap.registerPlugin(ScrollTrigger);
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        observer.unobserve(entry.target);
        load(entry.target);
      });
    }, { rootMargin: config.preload });
    images.forEach(function (img) { observer.observe(img); });
  }

  // Shared with CASE COMPARE, which plays its own SVG
  window.phSvgVisuals = { inline: inline, add: add };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
