/* CASES MENU (tablet and mobile): the case logos scroll sideways (CSS snaps each logo to the left edge, scrollbar hidden). Tapping a logo opens its case (native Webflow Tabs) and slides that logo to the left so it is fully in view. Desktop is left to CASES WHEEL. Hooks: [data-cases="menu"] (the Tabs menu). Snap CSS lives in the hidden embed in the Client cases section */
(function () {
  var config = {
    media: '(max-width: 991px)'
  };

  function init() {
    var mq = window.matchMedia(config.media);
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

    document.querySelectorAll('[data-cases="menu" i]').forEach(function (menu) {
      if (menu.dataset.casesMenuInit) return;
      menu.dataset.casesMenuInit = 'true';

      menu.addEventListener('click', function (event) {
        if (!mq.matches) return;
        var link = event.target.closest ? event.target.closest('.w-tab-link') : null;
        if (!link || !menu.contains(link)) return;
        var left = menu.scrollLeft + link.getBoundingClientRect().left - menu.getBoundingClientRect().left;
        menu.scrollTo({ left: left, behavior: reduce.matches ? 'auto' : 'smooth' });
      });
    });
  }

  // Run after Webflow's own tabs setup
  window.Webflow = window.Webflow || [];
  window.Webflow.push(init);
})();
