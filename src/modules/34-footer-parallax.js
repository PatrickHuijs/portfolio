/* FOOTER PARALLAX (after Osmo's Footer Parallax Effect): while the footer scrolls into view, its content slides up from a quarter of its height lower down in the clip of the footer (so it seems to come out from under the page), and a dark layer over it fades from half to none. Hooks in the Footer component: [data-footer-parallax="wrap"] (the clipping root, also the scroll trigger), [data-footer-parallax="inner"] (the footer that moves), [data-footer-parallax="dark"] (the dark layer, opacity 0 natively). Without GSAP/ScrollTrigger or with reduced motion the footer just sits still */
(function () {
  var config = {
    shift: -25,   // percent of the footer height the content starts above its place
    dark: 0.5     // opacity of the dark layer at the start
  };

  function hook(root, name) {
    return root.querySelector('[data-footer-parallax="' + name + '" i]');
  }

  function init() {
    if (!window.gsap || !window.ScrollTrigger) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    gsap.registerPlugin(ScrollTrigger);

    document.querySelectorAll('[data-footer-parallax="wrap" i]').forEach(function (wrap) {
      if (wrap.dataset.footerParallaxReady) return;
      wrap.dataset.footerParallaxReady = 'true';
      var inner = hook(wrap, 'inner');
      var dark = hook(wrap, 'dark');
      if (!inner && !dark) return;

      var timeline = gsap.timeline({
        scrollTrigger: {
          trigger: wrap,
          start: 'clamp(top bottom)',
          end: 'clamp(top top)',
          scrub: true
        }
      });
      if (inner) timeline.from(inner, { yPercent: config.shift, ease: 'none' }, 0);
      if (dark) timeline.from(dark, { opacity: config.dark, ease: 'none' }, 0);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
