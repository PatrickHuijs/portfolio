/* CASES MENU (tablet and mobile): the case logos scroll sideways (CSS snaps each logo to the left edge, scrollbar hidden). Tapping a logo opens its case (native Webflow Tabs) and slides that logo to the left so it is fully in view. Swiping a case left or right opens the next or previous case, the same way as tapping its logo. Desktop is left to CASES WHEEL. Hooks: [data-cases="menu"] (the Tabs menu); the case panes are the Tabs content of the same Tabs element. Snap CSS lives in the hidden embed in the Client cases section */
(function () {
  var config = {
    media: '(max-width: 991px)',
    swipe: 50,   // px a finger must travel sideways to count as a swipe
    ratio: 1.5   // sideways travel must be this many times the vertical travel, so page scrolling is left alone
  };

  function init() {
    var mq = window.matchMedia(config.media);
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

    document.querySelectorAll('[data-cases="menu" i]').forEach(function (menu) {
      if (menu.dataset.casesMenuInit) return;
      menu.dataset.casesMenuInit = 'true';

      var links = Array.prototype.slice.call(menu.querySelectorAll('.w-tab-link'));
      var tabs = menu.closest('.w-tabs');
      var content = tabs ? tabs.querySelector('.w-tab-content') : null;

      menu.addEventListener('click', function (event) {
        if (!mq.matches) return;
        var link = event.target.closest ? event.target.closest('.w-tab-link') : null;
        if (!link || !menu.contains(link)) return;
        var left = menu.scrollLeft + link.getBoundingClientRect().left - menu.getBoundingClientRect().left;
        menu.scrollTo({ left: left, behavior: reduce.matches ? 'auto' : 'smooth' });
      });

      if (!content || links.length < 2) return;
      var startX = 0;
      var startY = 0;
      var tracking = false;

      content.addEventListener('touchstart', function (event) {
        if (!mq.matches || event.touches.length !== 1) return;
        tracking = true;
        startX = event.touches[0].clientX;
        startY = event.touches[0].clientY;
      }, { passive: true });

      content.addEventListener('touchend', function (event) {
        if (!tracking) return;
        tracking = false;
        var touch = event.changedTouches[0];
        var dx = touch.clientX - startX;
        var dy = touch.clientY - startY;
        if (Math.abs(dx) < config.swipe || Math.abs(dx) < Math.abs(dy) * config.ratio) return;
        var current = links.findIndex(function (link) { return link.classList.contains('w--current'); });
        var next = current + (dx < 0 ? 1 : -1);
        if (current === -1 || next < 0 || next >= links.length) return;
        links[next].click(); // native tab switch; the click also slides the logo into view above
      }, { passive: true });

      content.addEventListener('touchcancel', function () {
        tracking = false;
      }, { passive: true });
    });
  }

  // Run after Webflow's own tabs setup
  window.Webflow = window.Webflow || [];
  window.Webflow.push(init);
})();
