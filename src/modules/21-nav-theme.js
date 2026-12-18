/* NAV THEME: the sticky nav stays readable over every section. On every scroll frame it checks what sits behind the nav and sets data-nav-theme="dark" | "light" on the nav. The logo and the menu button also get their own check: over a white block inside a dark page (e.g. the article on a blog post, the letter on Approach) only the one that sits on the block turns dark. Where a section edge runs through the logo or the plus, a copy of it in the other colour ([data-nav-ghost], added by this script) is clipped to the part behind which the background differs, so the letters never disappear half way. Hooks: [data-nav="bar"] (nav root), [data-nav="logo"], [data-menu="toggle"], [data-nav-theme="dark"] on each dark section, [data-nav-theme="light"] on each white block inside a dark section or page. State CSS lives in Global Custom Code > Nav */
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

    // What sits behind a point: a white block, a dark section or the page itself
    function bgAt(x, y) {
      if (lights.some(function (el) { return covers(el, x, y); })) return 'light';
      if (darks.some(function (el) { return covers(el, x, y); })) return 'dark';
      return 'page';
    }

    // A copy of the item's content on top of it, in the colour of the other background
    var ghosts = items.map(function (item) {
      var ghost = document.createElement('span');
      ghost.setAttribute('data-nav-ghost', '');
      ghost.setAttribute('aria-hidden', 'true');
      Array.prototype.forEach.call(item.children, function (child) {
        var copy = child.cloneNode(true);
        Array.prototype.forEach.call(copy.querySelectorAll('[id]'), function (el) { el.removeAttribute('id'); });
        ghost.appendChild(copy);
      });
      item.appendChild(ghost);
      return ghost;
    });

    function split(item, ghost, itemBg) {
      var r = item.getBoundingClientRect();
      var x = r.left + r.width / 2;
      var top = bgAt(x, r.top + 0.5);
      var bottom = bgAt(x, r.bottom - 0.5);
      var show = 'none';
      var other = null;
      if (top !== itemBg && bottom !== itemBg) {
        show = 'all';
        other = top;
      } else if (top !== bottom) {
        // Find the section edge inside the item
        var low = r.top;
        var high = r.bottom;
        for (var i = 0; i < 12; i++) {
          var mid = (low + high) / 2;
          if (bgAt(x, mid) === top) low = mid;
          else high = mid;
        }
        var edge = (low + high) / 2 - r.top;
        if (top !== itemBg) {
          show = 'inset(0 0 ' + (r.height - edge).toFixed(2) + 'px 0)';
          other = top;
        } else {
          show = 'inset(' + edge.toFixed(2) + 'px 0 0 0)';
          other = bottom;
        }
      }
      if (show === 'none') {
        if (ghost.style.clipPath !== '') ghost.style.clipPath = '';
        return;
      }
      ghost.style.clipPath = show === 'all' ? 'none' : show;
      if (ghost.getAttribute('data-nav-ghost') !== other) ghost.setAttribute('data-nav-ghost', other);
    }

    function check() {
      ticking = false;
      var bar = nav.getBoundingClientRect();
      var y = bar.top + bar.height / 2;
      var theme = darks.some(function (el) { return covers(el, null, y); }) ? 'dark' : 'light';
      if (nav.getAttribute('data-nav-theme') !== theme) nav.setAttribute('data-nav-theme', theme);

      items.forEach(function (item, index) {
        var r = item.getBoundingClientRect();
        if (lights.length) {
          var over = lights.some(function (el) { return covers(el, r.left + r.width / 2, y); });
          if (over && !item.hasAttribute('data-nav-theme')) item.setAttribute('data-nav-theme', 'light');
          if (!over && item.hasAttribute('data-nav-theme')) item.removeAttribute('data-nav-theme');
        }
        var itemBg = item.hasAttribute('data-nav-theme') ? 'light' : (theme === 'dark' ? 'dark' : 'page');
        split(item, ghosts[index], itemBg);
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
