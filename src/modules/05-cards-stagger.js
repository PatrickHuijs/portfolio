/* CARDS STAGGER ON SCROLL. Hooks: [data-scroll-stagger="wrapper"], [data-scroll-stagger="item"]. Optional on the wrapper: [data-scroll-stagger-scrub="true"] = the cards slide up from the bottom one by one, tied to the scroll position; [data-scroll-stagger-amount] = delay between the cards in seconds (default 0.15 with scrub, 0.1 without). Higher = more difference between the cards */
(function () {
  var scrubConfig = {
    y: '8rem',
    stagger: 0.15,
    start: 'top bottom',
    end: 'top 60%'
  };

  function isOn(value) {
    return ['true', 'yes', '1'].indexOf((value || '').trim().toLowerCase()) !== -1;
  }

  function amountOf(wrapper, fallback) {
    var value = parseFloat(wrapper.getAttribute('data-scroll-stagger-amount'));
    return isNaN(value) || value < 0 ? fallback : value;
  }

  function init() {
    if (!window.gsap || !window.ScrollTrigger) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    gsap.registerPlugin(ScrollTrigger);

    gsap.utils.toArray('[data-scroll-stagger="wrapper" i]').forEach(function (wrapper) {
      var items = wrapper.querySelectorAll('[data-scroll-stagger="item" i]');
      if (!items.length) return;

      if (isOn(wrapper.getAttribute('data-scroll-stagger-scrub'))) {
        gsap.fromTo(items,
          { y: scrubConfig.y, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            ease: 'power2.out',
            stagger: amountOf(wrapper, scrubConfig.stagger),
            scrollTrigger: {
              trigger: wrapper,
              start: scrubConfig.start,
              end: scrubConfig.end,
              scrub: true
            }
          }
        );
        return;
      }

      gsap.fromTo(items,
        { y: '15%', opacity: 0 },
        {
          y: '0%',
          opacity: 1,
          stagger: amountOf(wrapper, 0.1),
          scrollTrigger: {
            trigger: wrapper,
            start: 'top bottom',
            end: 'top center',
            scrub: false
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
