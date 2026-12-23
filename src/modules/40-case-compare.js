/* CASE COMPARE: before and after of a part of a client's website, e.g. the old homepage, the old homepage with handwritten notes, the new homepage. When it scrolls into view it plays once by itself, step by step: every next step fades in over the old page. A step that is an .svg file with the hooks of SVG VISUALS ([data-how-anim], [data-how-at], [data-how-time]) builds itself up each time it shows, e.g. the notes write themselves or the new section comes to life. The toggle at the top switches by hand, which stops the automatic play. Hooks: [data-case-compare] (wrapper) with inside it a COMPARE TOGGLE ([data-toggle-init]) whose buttons have [data-case-step], "old" for the first one and a name for each next one, e.g. "notes" | "new", and for each next step an Image element on top of the old one with [data-case-image] = the same name. On the page itself the last step is selected, so without scripts the result shows. With reduced motion the toggle switches without animation and nothing plays by itself */
(function () {
  var config = {
    start: 'top 60%',
    first: 0.8,   // seconds the old page shows before the next step
    hold: 2.2,    // seconds a step stays after its last movement
    fade: 0.9,
    fadeNotes: 0.4
  };

  function name(el, attribute) {
    return (el.getAttribute(attribute) || '').trim().toLowerCase();
  }

  function init() {
    if (!window.gsap) return;
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var tools = window.phSvgVisuals;

    document.querySelectorAll('[data-case-compare]').forEach(function (root) {
      var toggle = root.querySelector('[data-toggle-init]');
      var buttons = Array.prototype.slice.call(root.querySelectorAll('[data-case-step]'));
      if (!toggle || buttons.length < 2 || root.dataset.caseCompareReady) return;

      // Every step after the first one: its image, and for an .svg the timeline that builds it up
      var layers = buttons.slice(1).map(function (btn) {
        var step = name(btn, 'data-case-step');
        var image = Array.prototype.slice.call(root.querySelectorAll('[data-case-image]')).filter(function (el) {
          return name(el, 'data-case-image') === step;
        })[0];
        return { step: step, el: image, timeline: null, write: null };
      }).filter(function (layer) { return layer.el; });
      if (!layers.length) return;
      root.dataset.caseCompareReady = 'true';

      var first = name(buttons[0], 'data-case-step');
      var last = layers[layers.length - 1].step;
      var step = last;
      var auto = null;
      var played = false;

      function select(value) {
        buttons.forEach(function (btn) { if (name(btn, 'data-case-step') === value) btn.click(); });
      }

      function show(value, motion) {
        if (value === step) return;
        step = value;
        layers.forEach(function (layer) {
          var on = layer.step === value;
          var notes = layer.step === 'notes';
          var duration = !motion || (notes && on) ? 0 : (notes ? config.fadeNotes : config.fade);
          gsap.to(layer.el, { autoAlpha: on ? 1 : 0, duration: duration, ease: 'power2.inOut', overwrite: 'auto' });
          if (!layer.write) return;
          if (!on) {
            layer.timeline.pause();
            return;
          }
          // A fresh timeline, so every play starts with an empty page
          layer.timeline.kill();
          layer.timeline = layer.write();
          if (motion) layer.timeline.play();
          else layer.timeline.progress(1);
        });
      }

      // The toggle has its own script (click, arrow keys); this follows whichever button is selected
      new MutationObserver(function () {
        var active = buttons.filter(function (btn) { return btn.hasAttribute('data-toggle-active'); })[0];
        if (active) show(name(active, 'data-case-step'), !reduce);
      }).observe(toggle, { attributes: true, subtree: true, attributeFilter: ['data-toggle-active'] });

      if (reduce) {
        layers.forEach(function (layer) { gsap.set(layer.el, { autoAlpha: layer.step === last ? 1 : 0 }); });
        return;
      }

      layers.forEach(function (layer) { gsap.set(layer.el, { autoAlpha: 0 }); });
      step = first;
      select(first);

      function stop() {
        if (auto) auto.kill();
        auto = null;
        played = true;
      }
      toggle.addEventListener('pointerdown', stop);
      toggle.addEventListener('keydown', stop);

      function prepare(layer) {
        var url = layer.el.currentSrc || layer.el.src || '';
        if (!tools || !window.fetch || !/\.svg(\?|$)/i.test(url)) return Promise.resolve();
        return fetch(url)
          .then(function (response) { return response.ok ? response.text() : Promise.reject(); })
          .then(function (text) {
            var svg = tools.inline(layer.el, text);
            if (!svg) return;
            gsap.set(svg, { autoAlpha: step === layer.step ? 1 : 0 });
            layer.el.parentNode.replaceChild(svg, layer.el);
            layer.el = svg;
            layer.write = function () {
              var tl = gsap.timeline({ paused: true });
              svg.querySelectorAll('[data-how-anim]').forEach(function (el) { tools.add(tl, el); });
              return tl;
            };
            layer.timeline = layer.write();
            if (step === layer.step) layer.timeline.play();
          })
          .catch(function () {});
      }

      function play() {
        if (played || !window.ScrollTrigger) return;
        gsap.registerPlugin(ScrollTrigger);
        ScrollTrigger.create({
          trigger: root,
          start: config.start,
          once: true,
          onEnter: function () {
            if (played) return;
            auto = gsap.timeline();
            var at = config.first;
            layers.forEach(function (layer) {
              auto.call(select, [layer.step], at);
              at += (layer.timeline ? layer.timeline.duration() : 1.5) + config.hold;
            });
          }
        });
      }

      Promise.all(layers.map(prepare)).then(play);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
