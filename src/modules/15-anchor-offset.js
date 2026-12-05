/* ANCHOR OFFSET: in-page links (href="#id") stop at the target's scroll-margin-top, set natively on the target's class (e.g. card-step_component = 6rem). Webflow's own anchor scroll ignores scroll-margin, so this takes over: smooth via Lenis, native scrollIntoView with reduced motion. Tab links are left to Webflow. Hooks: none */
(function () {
  var config = {
    duration: 1.2
  };

  function targetOf(link) {
    var href = link.getAttribute('href') || '';
    if (href.length < 2 || href.charAt(0) !== '#') return null;
    try {
      return document.getElementById(decodeURIComponent(href.slice(1)));
    } catch (error) {
      return null;
    }
  }

  function init() {
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

    document.querySelectorAll('a[href^="#"]').forEach(function (link) {
      if (link.dataset.anchorInit) return;
      if (link.matches('.w-tab-link, [data-w-tab], [role="tab"]')) return;
      if (link.closest('.w-tab-menu')) return;
      link.dataset.anchorInit = 'true';

      link.addEventListener('click', function (event) {
        var target = targetOf(link);
        if (!target) return;
        event.preventDefault();
        // Keep Webflow's own anchor scroll (on the document) from running as well
        event.stopPropagation();

        var margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
        var top = target.getBoundingClientRect().top + window.scrollY - margin;

        if (window.lenis && typeof window.lenis.scrollTo === 'function' && !reduce.matches) {
          window.lenis.scrollTo(top, { duration: config.duration });
        } else {
          target.scrollIntoView({ behavior: reduce.matches ? 'auto' : 'smooth' });
        }
        if (history.pushState) history.pushState(null, '', '#' + target.id);
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
