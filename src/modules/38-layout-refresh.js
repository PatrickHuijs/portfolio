/* LAYOUT REFRESH: keeps every scroll animation on its real position. ScrollTrigger measures the page once at load, but lazy images (e.g. the large visuals on the case pages) give the page its full height later, so everything below them (footer reveal, footer parallax) would play far too early. When the height of the page changes, all positions are measured again. No hooks: works on every page. Without GSAP/ScrollTrigger it does nothing */
(function () {
  var config = {
    delay: 120,     // ms the height has to be stable before measuring again
    maxWait: 400,   // ms after which it measures anyway, so a row of loading images can't postpone it
    threshold: 4    // px: smaller changes are ignored
  };

  function init() {
    if (!window.gsap || !window.ScrollTrigger || !window.ResizeObserver) return;
    var measured = -1; // the first callback only stores the height
    var timer = 0;
    var waitingSince = 0;

    function height() {
      return document.body.offsetHeight;
    }

    function refresh() {
      timer = 0;
      waitingSince = 0;
      if (Math.abs(height() - measured) < config.threshold) return;
      ScrollTrigger.refresh();
      measured = height();
    }

    new ResizeObserver(function () {
      if (measured < 0) {
        measured = height();
        return;
      }
      if (Math.abs(height() - measured) < config.threshold) return;
      var now = Date.now();
      if (!waitingSince) waitingSince = now;
      clearTimeout(timer);
      timer = setTimeout(refresh, Math.max(0, Math.min(config.delay, waitingSince + config.maxWait - now)));
    }).observe(document.body);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
