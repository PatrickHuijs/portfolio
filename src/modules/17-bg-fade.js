/* BG FADE OUT: a background layer fades out while a trigger element scrolls up into view, so the section's own dark background takes over. Used in the problem section: the shader glow (.problem_shader-sticky) fades out as the cards come up, over the same scroll range as the cards stagger. Hooks: [data-bg-fade="layer"] and [data-bg-fade="trigger"] in the same section */
(function () {
  var config = {
    start: 'top bottom', // trigger top hits the bottom of the screen: layer fully visible
    end: 'top 60%'       // trigger top at 60% of the screen: layer gone
  };

  function init() {
    if (!window.gsap || !window.ScrollTrigger) return;
    gsap.registerPlugin(ScrollTrigger);

    document.querySelectorAll('[data-bg-fade="layer" i]').forEach(function (layer) {
      if (layer.dataset.bgFadeInit) return;
      var scope = layer.closest('section') || document;
      var trigger = scope.querySelector('[data-bg-fade="trigger" i]');
      if (!trigger) return;
      layer.dataset.bgFadeInit = 'true';

      gsap.fromTo(layer,
        { opacity: 1 },
        {
          opacity: 0,
          ease: 'none',
          scrollTrigger: {
            trigger: trigger,
            start: config.start,
            end: config.end,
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
