/* PARALLAX IMAGES. Hooks: [data-img-parallax="trigger"] with [data-animation="true"], child [data-img-parallax="target"]; optional [data-parallax] strength in % (default 9), [data-direction="reverse"]. Reveal mode (used in the CTA: the gradient slides out from under the section above): set [data-parallax-from] and [data-parallax-to] (y in % of the target, e.g. -33 and 0) and optionally [data-parallax-end] (ScrollTrigger end, default "bottom top"; "top top" = done when the section reaches the top) */
(function () {
  function isOn(value) {
    return ['true', 'yes', '1'].indexOf((value || '').trim().toLowerCase()) !== -1;
  }

  function init() {
    if (!window.gsap || !window.ScrollTrigger) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    gsap.registerPlugin(ScrollTrigger);

    gsap.utils.toArray('[data-img-parallax="trigger" i]').forEach(function (trigger) {
      if (!isOn(trigger.getAttribute('data-animation'))) return;
      var target = trigger.querySelector('[data-img-parallax="target" i]');
      if (!target) return;

      var strength = parseFloat(trigger.getAttribute('data-parallax')) || 9;
      var direction = (trigger.getAttribute('data-direction') || '').trim().toLowerCase() === 'reverse' ? -1 : 1;
      var from = parseFloat(trigger.getAttribute('data-parallax-from'));
      var to = parseFloat(trigger.getAttribute('data-parallax-to'));
      if (isNaN(from) || isNaN(to)) {
        from = strength * direction;
        to = -strength * direction;
      }
      var end = (trigger.getAttribute('data-parallax-end') || 'bottom top').trim();

      gsap.fromTo(target,
        { y: from + '%' },
        {
          y: to + '%',
          ease: 'none',
          scrollTrigger: {
            trigger: trigger,
            start: 'top bottom',
            end: end,
            scrub: true,
            invalidateOnRefresh: true
          }
        }
      );
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
