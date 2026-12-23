/* CASE HERO: the image at the top of a case page becomes a short scene. It starts zoomed in on the client's headline, the page builds itself up and the camera pulls back until the whole screen is visible. Hook: [data-case-hero="URL"] on the wrapper of the hero image (position relative, overflow hidden); the URL is an SVG file with the layers of the scene, the image inside the wrapper is the end frame. The intro (headline, text, buttons) plays when the top of the image comes in view, the rest once enough of it is visible. In the SVG file, on <svg>: viewBox = the end frame, [data-camera] = "x y width" where the camera starts, [data-camera-at] / [data-camera-time] = start and duration in seconds, [data-screen] = colour behind the scene while it loads. On each layer (<image>, or <rect> for a frosted panel): [data-part] = "intro" | "build", [data-anim] = one or more of "rise" | "drop" | "mask" | "reveal" | "slide" | "pop" | "zoom" | "wipe" | "grow", [data-at] = start in seconds within its part, one per animation, [data-radius] = corner radius, [data-glass] = blur behind the panel. All sizes in viewBox units. Without GSAP, with reduced motion or if the file fails to load, the image stays as it is */
(function () {
  var config = {
    intro: 'top 92%',
    build: 'top 58%',
    handover: 1.05 // the camera can start this many seconds into the intro
  };

  function number(el, name, fallback) {
    var value = parseFloat(el.getAttribute(name));
    return isNaN(value) ? fallback : value;
  }

  var animations = {
    rise: function (tl, el, at) {
      tl.fromTo(el, { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.8, ease: 'power3.out' }, at);
    },
    drop: function (tl, el, at) {
      tl.fromTo(el, { autoAlpha: 0, y: -24 }, { autoAlpha: 1, y: 0, duration: 0.8, ease: 'power3.out' }, at);
    },
    mask: function (tl, el, at) {
      tl.fromTo(el.firstChild, { yPercent: 110 }, { yPercent: 0, duration: 1, ease: 'power4.out' }, at);
    },
    reveal: function (tl, el, at, radius) {
      tl.fromTo(el,
        { clipPath: 'inset(100% 0% 0% 0% round ' + radius + 'px)' },
        { clipPath: 'inset(0% 0% 0% 0% round ' + radius + 'px)', duration: 1.4, ease: 'power3.inOut' }, at);
      tl.fromTo(el.firstChild, { scale: 1.25 }, { scale: 1, duration: 2, ease: 'power3.out' }, at + 0.2);
    },
    slide: function (tl, el, at) {
      tl.fromTo(el, { autoAlpha: 0, y: 90 }, { autoAlpha: 1, y: 0, duration: 1, ease: 'power4.out' }, at);
    },
    pop: function (tl, el, at) {
      tl.fromTo(el, { autoAlpha: 0, y: 40, scale: 0.85 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.7, ease: 'power3.out' }, at);
    },
    zoom: function (tl, el, at) {
      tl.fromTo(el, { scale: 0 }, { scale: 1, duration: 0.6, ease: 'back.out(2)' }, at);
    },
    wipe: function (tl, el, at) {
      tl.fromTo(el, { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.3, ease: 'power2.inOut' }, at);
    },
    grow: function (tl, el, at) {
      tl.fromTo(el, { scaleX: 0, transformOrigin: '0% 50%' }, { scaleX: 1, duration: 0.55, ease: 'power2.out' }, at);
    }
  };

  function createLayer(node) {
    var el = document.createElement('div');
    var radius = number(node, 'data-radius', 0);
    el.setAttribute('data-case-hero-layer', node.getAttribute('data-layer') || '');
    el.style.cssText = 'position:absolute;overflow:hidden;padding:0;' +
      'left:' + number(node, 'x', 0) + 'px;top:' + number(node, 'y', 0) + 'px;' +
      'width:' + number(node, 'width', 0) + 'px;height:' + number(node, 'height', 0) + 'px;' +
      (radius ? 'border-radius:' + radius + 'px;' : '');
    var src = node.getAttribute('href');
    if (src) {
      var img = document.createElement('img');
      img.alt = '';
      img.src = src;
      img.style.cssText = 'display:block;width:100%;height:100%;max-width:none;object-fit:fill';
      el.appendChild(img);
    } else {
      var glass = 'blur(' + number(node, 'data-glass', 0) + 'px)';
      el.style.background = 'rgba(255,255,255,' + number(node, 'fill-opacity', 1) + ')';
      el.style.webkitBackdropFilter = glass;
      el.style.backdropFilter = glass;
    }
    return el;
  }

  function build(wrapper, text) {
    var svg = new DOMParser().parseFromString(text, 'image/svg+xml').documentElement;
    var box = (svg.getAttribute('viewBox') || '').split(/[\s,]+/).map(Number);
    var from = (svg.getAttribute('data-camera') || '').split(/[\s,]+/).map(Number);
    var nodes = Array.prototype.slice.call(svg.querySelectorAll('[data-layer]'));
    if (box.length !== 4 || from.length !== 3 || !nodes.length) return Promise.reject();

    var stage = document.createElement('div');
    stage.setAttribute('aria-hidden', 'true');
    stage.style.cssText = 'position:absolute;inset:0;overflow:hidden;padding:0';
    var scene = document.createElement('div');
    scene.style.cssText = 'position:absolute;left:0;top:0;padding:0;transform-origin:0 0;width:' + box[2] + 'px;height:' + box[3] + 'px';
    stage.appendChild(scene);

    var intro = gsap.timeline({ paused: true });
    var rest = gsap.timeline({ paused: true });
    var camera = { x: from[0], y: from[1], width: from[2] };

    function place() {
      var scale = wrapper.clientWidth / camera.width;
      scene.style.transform = 'scale(' + scale + ') translate(' + -camera.x + 'px,' + -camera.y + 'px)';
    }

    nodes.forEach(function (node) {
      var el = createLayer(node);
      scene.appendChild(el);
      var tl = (node.getAttribute('data-part') || '').trim().toLowerCase() === 'intro' ? intro : rest;
      var starts = (node.getAttribute('data-at') || '').trim().split(/\s+/);
      (node.getAttribute('data-anim') || '').trim().toLowerCase().split(/\s+/).forEach(function (name, i) {
        if (animations[name]) animations[name](tl, el, parseFloat(starts[i]) || 0, number(node, 'data-radius', 0));
      });
    });

    rest.to(camera, {
      x: box[0],
      y: box[1],
      width: box[2],
      duration: number(svg, 'data-camera-time', 2.3),
      ease: 'power3.inOut',
      onUpdate: place
    }, number(svg, 'data-camera-at', 0));

    var images = Array.prototype.slice.call(scene.querySelectorAll('img'));
    return Promise.all(images.map(function (img) { return img.decode(); })).then(function () {
      wrapper.appendChild(stage);
      // Render every start state before the first frame
      intro.progress(1).progress(0);
      rest.progress(1).progress(0);
      place();
      if (window.ResizeObserver) new ResizeObserver(place).observe(wrapper);
      else window.addEventListener('resize', place);

      var visible = false;
      var ready = false;
      function go() { if (visible && ready) rest.play(); }
      intro.call(function () { ready = true; go(); }, null, config.handover);

      ScrollTrigger.create({ trigger: wrapper, start: config.intro, once: true, onEnter: function () { intro.play(); } });
      ScrollTrigger.create({ trigger: wrapper, start: config.build, once: true, onEnter: function () { visible = true; go(); } });
    });
  }

  function init() {
    if (!window.gsap || !window.ScrollTrigger || !window.fetch || !window.DOMParser) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    gsap.registerPlugin(ScrollTrigger);

    document.querySelectorAll('[data-case-hero]').forEach(function (wrapper) {
      var url = (wrapper.getAttribute('data-case-hero') || '').trim();
      var img = wrapper.querySelector('img');
      if (!url || !img || wrapper.dataset.caseHeroReady) return;
      wrapper.dataset.caseHeroReady = 'true';
      // The end frame waits, so it never flashes before the scene starts
      img.style.opacity = '0';
      function show() { img.style.opacity = ''; }
      fetch(url)
        .then(function (response) { return response.ok ? response.text() : Promise.reject(); })
        .then(function (text) {
          var screen = /data-screen="([^"]+)"/.exec(text);
          if (screen) wrapper.style.backgroundColor = screen[1];
          return build(wrapper, text);
        })
        .then(show, show);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
