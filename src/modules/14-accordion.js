/* ACCORDION: native details/summary (Accordion component). The answer opens with a height animation and slides up as a block; on close it slides back down as a block while the item folds shut. Hooks: [data-accordion="item"] (the details element), [data-accordion="wrap"] (height animates), [data-accordion="answer"] (slides up and down). While closing the item gets [data-state="closing"]. Plus/minus CSS lives in Global Custom Code > Basics. Without GSAP or with reduced motion the native toggle stays */
(function () {
  var config = {
    openDuration: 0.6,
    closeDuration: 0.45,
    slide: '1.5rem'   // how far the answer slides up while it opens, and back down while it closes
  };

  function init() {
    if (!window.gsap) return;
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

    document.querySelectorAll('[data-accordion="item" i]').forEach(function (item) {
      if (item.dataset.accordionInit) return;
      var toggle = item.querySelector('summary');
      var wrap = item.querySelector('[data-accordion="wrap" i]');
      var answer = item.querySelector('[data-accordion="answer" i]');
      if (!toggle || !wrap || !answer) return;
      item.dataset.accordionInit = 'true';

      function refresh() {
        if (window.ScrollTrigger) ScrollTrigger.refresh();
      }

      toggle.addEventListener('click', function (event) {
        if (reduce.matches) return;
        event.preventDefault();
        gsap.killTweensOf([wrap, answer]);
        var closing = item.getAttribute('data-state') === 'closing';

        // Open (or reopen while closing): the wrap grows to its full height, the answer slides up into place
        if (!item.open || closing) {
          var from = item.open ? wrap.offsetHeight : 0;
          item.open = true;
          item.removeAttribute('data-state');
          gsap.fromTo(wrap,
            { height: from },
            { height: 'auto', duration: config.openDuration, ease: 'power3.out', clearProps: 'height', onComplete: refresh }
          );
          gsap.to(answer,
            { startAt: closing ? {} : { y: config.slide, opacity: 0 }, y: 0, opacity: 1, duration: config.openDuration, ease: 'power3.out', clearProps: 'transform,opacity' }
          );
          return;
        }

        // Close: the answer slides back down as a block and fades, the wrap folds shut, then the details element closes
        item.setAttribute('data-state', 'closing');
        gsap.to(answer, { y: config.slide, opacity: 0, duration: config.closeDuration, ease: 'power3.inOut' });
        gsap.fromTo(wrap,
          { height: wrap.offsetHeight },
          {
            height: 0,
            duration: config.closeDuration,
            ease: 'power3.inOut',
            onComplete: function () {
              item.open = false;
              item.removeAttribute('data-state');
              gsap.set([wrap, answer], { clearProps: 'height,transform,opacity' });
              refresh();
            }
          }
        );
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
