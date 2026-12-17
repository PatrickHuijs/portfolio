/* NAV THEME: the sticky nav stays readable over every section. On every scroll frame it checks what sits behind the nav and sets data-nav-theme="dark" | "light" on the nav. The logo and the menu button also get their own check: over a white block inside a dark page (e.g. the article on a blog post, the letter on Approach) only the one that sits on the block turns dark. Hooks: [data-nav="bar"] (nav root), [data-nav="logo"], [data-menu="toggle"], [data-nav-theme="dark"] on each dark section, [data-nav-theme="light"] on each white block inside a dark section or page. State CSS lives in Global Custom Code > Nav; the colour transition is native on .nav_component */
(function () {
  function init() {
    var nav = document.querySelector('[data-nav="bar" i]');
    if (!nav) return;

    function blocks(theme) {
      return Array.prototype.slice.call(document.querySelectorAll('[data-nav-theme="' + theme + '" i]'))
        .filter(function (el) { return !nav.contains(el); });
    }

    var darks = blocks('dark');
    var lights = blocks('light');
    var items = Array.prototype.slice.call(nav.querySelectorAll('[data-nav="logo" i], [data-menu="toggle" i]'));
    var ticking = false;

    function covers(el, x, y) {
      var r = el.getBoundingClientRect();
      return r.top <= y && r.bottom >= y && (x === null || (r.left <= x && r.right >= x));
    }

    function check() {
      ticking = false;
      var bar = nav.getBoundingClientRect();
      var y = bar.top + bar.height / 2;
      var theme = darks.some(function (el) { return covers(el, null, y); }) ? 'dark' : 'light';
      if (nav.getAttribute('data-nav-theme') !== theme) nav.setAttribute('data-nav-theme', theme);

      if (!lights.length) return;
      items.forEach(function (item) {
        var r = item.getBoundingClientRect();
        var over = lights.some(function (el) { return covers(el, r.left + r.width / 2, y); });
        if (over && !item.hasAttribute('data-nav-theme')) item.setAttribute('data-nav-theme', 'light');
        if (!over && item.hasAttribute('data-nav-theme')) item.removeAttribute('data-nav-theme');
      });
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
