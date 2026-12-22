/* TEXT SCRUB: paragraph starts greyed out and fills in letter by letter, tied to the scroll position. Hooks: [data-text-scrub] (any value except "false", "no", "0" or "none"). Optional: [data-text-scrub-start] (ScrollTrigger start, default "top 85%"), [data-text-scrub-end] (default "bottom 55%"), and [data-text-scrub-start-mobile] / [data-text-scrub-end-mobile] to override them up to 767px wide. Used on the Approach page opening and closing paragraphs. Skipped with prefers-reduced-motion or without GSAP, ScrollTrigger and SplitText (text then stays fully visible) */
(function () {
  var config = {
    fromOpacity: 0.2,
    start: 'top 85%',
    end: 'bottom 55%',
    mobile: '(max-width: 767px)'
  };

  function isOff(value) {
    return ['false', 'no', '0', 'none'].indexOf((value || '').trim().toLowerCase()) !== -1;
  }

  function attr(el, name, fallback) {
    var value = (el.getAttribute(name) || '').trim();
    return value || fallback;
  }

  // Mobile value first (when set), then the general value, then the default. Functions, so ScrollTrigger reads them again on resize
  function position(el, name, fallback) {
    return function () {
      var general = attr(el, name, fallback);
      return window.matchMedia(config.mobile).matches ? attr(el, name + '-mobile', general) : general;
    };
  }

  function init() {
    var targets = Array.prototype.filter.call(document.querySelectorAll('[data-text-scrub]'), function (el) {
      return !isOff(el.getAttribute('data-text-scrub'));
    });
    if (!targets.length) return;

    if (!window.gsap || !window.ScrollTrigger || !window.SplitText) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    gsap.registerPlugin(SplitText, ScrollTrigger);

    targets.forEach(function (el) {
      if (el.dataset.textScrubInit) return;
      el.dataset.textScrubInit = 'true';

      SplitText.create(el, {
        type: 'words, chars',
        autoSplit: true,
        wordsClass: 'word',
        charsClass: 'letter',
        onSplit: function (instance) {
          return gsap.fromTo(instance.chars,
            { opacity: config.fromOpacity },
            {
              opacity: 1,
              ease: 'none',
              stagger: 0.1,
              scrollTrigger: {
                trigger: el,
                start: position(el, 'data-text-scrub-start', config.start),
                end: position(el, 'data-text-scrub-end', config.end),
                scrub: true
              }
            }
          );
        }
      });
    });
  }

  function start() {
    var fonts = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    fonts.then(init);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
