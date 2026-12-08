/* NAV THEME: the sticky nav turns light while a dark section sits behind it. Checks which section is under the vertical middle of the nav on every scroll frame and sets data-nav-theme="dark" | "light" on the nav. Hooks: [data-nav="bar"] (nav root), [data-nav-theme="dark"] on each dark section. State CSS lives in Global Custom Code > Nav; the colour transition is native on .nav_component */
(function () {
  function init() {
    var nav = document.querySelector('[data-nav="bar" i]');
    if (!nav) return;
    var sections = Array.prototype.slice.call(document.querySelectorAll('[data-nav-theme="dark" i]'))
      .filter(function (el) { return el !== nav; });

    var state = '';
    var ticking = false;

    function check() {
      ticking = false;
      var bar = nav.getBoundingClientRect();
      var y = bar.top + bar.height / 2;
      var dark = sections.some(function (section) {
        var r = section.getBoundingClientRect();
        return r.top <= y && r.bottom >= y;
      });
      var next = dark ? 'dark' : 'light';
      if (next !== state) {
        state = next;
        nav.setAttribute('data-nav-theme', state);
      }
    }

    function request() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(check);
    }

    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request);
    if (window.lenis && typeof window.lenis.on === 'function') window.lenis.on('scroll', check);
    check();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
