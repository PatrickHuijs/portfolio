/* SCROLL STEPS: text steps on the left scroll past while the visual on the right stays in view. The visuals lie on top of each other; when a step comes into view the current visual crossfades to that step's visual, and once it is in, its How it works animation plays (the same one as on the homepage, from 25-how-visuals.js). It plays again every time a step becomes active, also when scrolling back up. Below 768px every visual sits above its own text and plays once when it scrolls into view, like the homepage. With reduced motion the visuals switch without a fade and without animation. On desktop the step texts fade too: the active one is at 100% opacity, the others at 30%. Hooks: [data-scroll-steps="wrap"] (the section part), "step" (one per step), "content" (its text) and "visual" (the box that fades). Start state (only the first visual shows) lives in the hidden embed inside the wrap */
(function () {
  var config = {
    desktop: '(min-width: 768px)',
    mobile: '(max-width: 767px)',
    line: 'top 60%', // a step becomes active when the top of its text passes this line
    first: 'top 75%', // the first visual plays when the section reaches this point
    fade: 0.6,
    dim: 0.3, // opacity of the step texts that are not active (desktop)
    fadeOutDelay: 0.15, // the old visual leaves a bit later, so the background never shines through
    playDelay: 0.35 // the animation starts when the new visual is mostly in
  };

  function part(root, name) {
    return root.querySelector('[data-scroll-steps="' + name + '" i]');
  }

  function setup(wrap) {
    var steps = Array.prototype.slice.call(wrap.querySelectorAll('[data-scroll-steps="step" i]'))
      .map(function (step) {
        return {
          content: part(step, 'content') || step,
          visual: part(step, 'visual'),
          root: step.querySelector('[data-how-visual]'),
          tl: null
        };
      })
      .filter(function (step) { return step.visual; });
    if (!steps.length) return;

    var visuals = window.phHowVisuals;
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var animate = !!visuals && !reduce;
    var media = gsap.matchMedia();

    function clear(step) {
      if (visuals && step.root) visuals.reset(step.root, step.tl);
      step.tl = null;
    }

    media.add(config.desktop, function () {
      var active = 0;
      var seen = false;
      var call = null;
      var triggers = [];

      // Parts go to their start position before the visual fades in, so the end state never flashes
      function prepare(step) {
        if (!animate || !step.root) return;
        clear(step);
        step.tl = visuals.build(step.root, true);
      }

      function play(step, delay) {
        if (call) call.kill();
        call = null;
        if (!step.tl) return;
        call = gsap.delayedCall(delay, function () { if (step.tl) step.tl.play(); });
      }

      function show(index) {
        if (index === active || !steps[index]) return;
        active = index;
        prepare(steps[index]);
        steps.forEach(function (step, i) {
          var on = i === index;
          gsap.to(step.content, {
            opacity: on ? 1 : config.dim,
            duration: reduce ? 0 : config.fade,
            ease: 'power1.inOut',
            overwrite: true
          });
          gsap.to(step.visual, {
            autoAlpha: on ? 1 : 0,
            duration: reduce ? 0 : config.fade,
            delay: on || reduce ? 0 : config.fadeOutDelay,
            ease: 'power1.inOut',
            overwrite: true
          });
        });
        seen = true;
        play(steps[index], config.playDelay);
      }

      steps.forEach(function (step, i) {
        gsap.set(step.visual, { autoAlpha: i === 0 ? 1 : 0 });
        gsap.set(step.content, { opacity: i === 0 ? 1 : config.dim });
      });
      prepare(steps[0]);

      triggers.push(ScrollTrigger.create({
        trigger: wrap,
        start: config.first,
        once: true,
        onEnter: function () {
          if (seen) return;
          seen = true;
          play(steps[0], 0);
        }
      }));
      steps.forEach(function (step, i) {
        if (i === 0) return;
        triggers.push(ScrollTrigger.create({
          trigger: step.content,
          start: config.line,
          end: 'max',
          onEnter: function () { show(i); },
          onLeaveBack: function () { show(i - 1); }
        }));
      });

      return function () {
        if (call) call.kill();
        triggers.forEach(function (trigger) { trigger.kill(); });
        steps.forEach(function (step) {
          clear(step);
          gsap.killTweensOf([step.visual, step.content]);
          gsap.set(step.visual, { clearProps: 'opacity,visibility' });
          gsap.set(step.content, { clearProps: 'opacity' });
        });
      };
    });

    media.add(config.mobile, function () {
      if (animate) {
        steps.forEach(function (step) {
          if (step.root) step.tl = visuals.build(step.root);
        });
      }
      return function () { steps.forEach(clear); };
    });
  }

  function init() {
    if (!window.gsap || !window.ScrollTrigger) return;
    gsap.registerPlugin(ScrollTrigger);
    document.querySelectorAll('[data-scroll-steps="wrap" i]').forEach(function (wrap) {
      if (wrap.dataset.scrollStepsInit) return;
      wrap.dataset.scrollStepsInit = 'true';
      setup(wrap);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
