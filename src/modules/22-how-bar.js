/* HOW IT WORKS BAR (tablet and mobile): a sticky bar at the bottom with the five steps. While scrolling the page, the step in view slides to the middle of the bar. The bar can also be swiped (CSS snaps each step to the middle); tapping a step scrolls to its card (ANCHOR OFFSET) and centers it in the bar. The active step gets data-how-active="true", the same hook the desktop step list uses for its dark colour (CSS in the How it works section embed). Hooks: [data-how="bar"] (the scroller, its links point to #step-n). Snap and edge fade CSS live in the hidden embed at the top of the How it works section */
(function () {
  var config = {
    pause: 1200, // ms after the visitor swipes or taps the bar before scrolling the page re-centers it again
    line: 0.5 // part of the viewport height where a step counts as "in view"
  };

  function init() {
    var bar = document.querySelector('[data-how="bar" i]');
    if (!bar) return;
    var links = Array.prototype.slice.call(bar.querySelectorAll('a[href^="#"]'));
    var steps = links.map(function (link) {
      try {
        return document.getElementById(decodeURIComponent(link.getAttribute('href').slice(1)));
      } catch (error) {
        return null;
      }
    });
    if (!links.length) return;

    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    var active = -1;
    var touchedAt = 0;
    var ticking = false;

    function center(index, instant) {
      var link = links[index];
      if (!link || !bar.offsetParent) return;
      var left = link.offsetLeft + link.offsetWidth / 2 - bar.clientWidth / 2;
      bar.scrollTo({ left: left, behavior: instant || reduce.matches ? 'auto' : 'smooth' });
    }

    function check() {
      ticking = false;
      if (!bar.offsetParent) return; // bar hidden on desktop
      var line = window.innerHeight * config.line;
      var next = 0;
      steps.forEach(function (step, index) {
        if (step && step.getBoundingClientRect().top <= line) next = index;
      });
      if (next === active) return;
      active = next;
      links.forEach(function (link, index) {
        link.setAttribute('data-state', index === active ? 'active' : 'idle');
        link.setAttribute('data-how-active', index === active ? 'true' : 'false');
      });
      if (Date.now() - touchedAt > config.pause) center(active);
    }

    function request() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(check);
    }

    ['pointerdown', 'touchstart', 'wheel'].forEach(function (type) {
      bar.addEventListener(type, function () { touchedAt = Date.now(); }, { passive: true });
    });
    links.forEach(function (link, index) {
      link.addEventListener('click', function () {
        touchedAt = 0;
        center(index);
      });
    });

    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', function () {
      if (active > -1) center(active, true);
      request();
    });
    if (window.lenis && typeof window.lenis.on === 'function') window.lenis.on('scroll', request);
    check();
    if (active > -1) center(active, true);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
