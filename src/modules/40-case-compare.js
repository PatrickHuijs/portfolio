/* CASE COMPARE: before and after of a client's homepage in three steps: the old page, the old page with handwritten notes, the new page. When it scrolls into view it plays once by itself: the old page, the notes write themselves one by one, then the new page fades in over it. The toggle at the top switches by hand, which stops the automatic play. Hooks: [data-case-compare] (wrapper) with inside it a COMPARE TOGGLE ([data-toggle-init]) whose buttons have [data-case-step] = "old" | "notes" | "new", [data-case-image="new"] (image on top of the old one) and [data-case-image="notes"] (Image element with the notes as .svg; its parts use the hooks of SVG VISUALS: [data-how-anim], [data-how-at], [data-how-time]). On the page itself the new homepage is the selected step, so without scripts the result shows. With reduced motion the toggle switches without animation and nothing plays by itself */
(function () {
  var config = {
    start: 'top 60%',
    first: 0.8,   // seconds the old page shows before the notes
    hold: 2.2,    // seconds to read after the last note
    fade: 0.9,
    fadeNotes: 0.4
  };

  function init() {
    if (!window.gsap) return;
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    document.querySelectorAll('[data-case-compare]').forEach(function (root) {
      var toggle = root.querySelector('[data-toggle-init]');
      var buttons = Array.prototype.slice.call(root.querySelectorAll('[data-case-step]'));
      var next = root.querySelector('[data-case-image="new" i]');
      var notes = root.querySelector('[data-case-image="notes" i]');
      if (!toggle || !next || !notes || buttons.length < 2 || root.dataset.caseCompareReady) return;
      root.dataset.caseCompareReady = 'true';

      var writing = null; // timeline of the notes, once the file is in
      var write = null;   // makes a fresh timeline, so every play starts with an empty page
      var step = 'new';
      var auto = null;
      var played = false;

      function nameOf(btn) {
        return (btn.getAttribute('data-case-step') || '').trim().toLowerCase();
      }

      function select(name) {
        buttons.forEach(function (btn) { if (nameOf(btn) === name) btn.click(); });
      }

      function show(name, motion) {
        if (name === step) return;
        step = name;
        gsap.to(next, { autoAlpha: name === 'new' ? 1 : 0, duration: motion ? config.fade : 0, ease: 'power2.inOut', overwrite: true });
        gsap.to(notes, { autoAlpha: name === 'notes' ? 1 : 0, duration: motion && name !== 'notes' ? config.fadeNotes : 0, overwrite: true });
        if (writing) {
          if (name !== 'notes') {
            writing.pause();
          } else {
            writing.kill();
            writing = write();
            if (motion) writing.play();
            else writing.progress(1);
          }
        }
      }

      // The toggle has its own script (click, arrow keys); this follows whichever button is selected
      new MutationObserver(function () {
        var active = buttons.filter(function (btn) { return btn.hasAttribute('data-toggle-active'); })[0];
        if (active) show(nameOf(active), !reduce);
      }).observe(toggle, { attributes: true, subtree: true, attributeFilter: ['data-toggle-active'] });

      if (reduce) {
        gsap.set(notes, { autoAlpha: 0 });
        return;
      }

      gsap.set([next, notes], { autoAlpha: 0 });
      step = 'old';
      select('old');

      function stop() {
        if (auto) auto.kill();
        auto = null;
        played = true;
      }
      toggle.addEventListener('pointerdown', stop);
      toggle.addEventListener('keydown', stop);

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
            auto.call(select, ['notes'], config.first);
            auto.call(select, ['new'], config.first + (writing ? writing.duration() : 1.5) + config.hold);
          }
        });
      }

      var tools = window.phSvgVisuals;
      var url = notes.currentSrc || notes.src || '';
      if (!tools || !window.fetch || !/\.svg(\?|$)/i.test(url)) {
        play();
        return;
      }
      fetch(url)
        .then(function (response) { return response.ok ? response.text() : Promise.reject(); })
        .then(function (text) {
          var svg = tools.inline(notes, text);
          if (!svg) return;
          gsap.set(svg, { autoAlpha: step === 'notes' ? 1 : 0 });
          notes.parentNode.replaceChild(svg, notes);
          notes = svg;
          write = function () {
            var tl = gsap.timeline({ paused: true });
            svg.querySelectorAll('[data-how-anim]').forEach(function (el) { tools.add(tl, el); });
            return tl;
          };
          writing = write();
          if (step === 'notes') writing.play();
        })
        .catch(function () {})
        .then(play);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
