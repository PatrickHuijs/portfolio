/* ARTICLE REVEAL (blog template): the white article card slides up from the bottom, then the copy inside fades in one by one. Hooks: [data-article-reveal="layout|card|sidebar"]. Desktop: the card is [data-article-reveal="card"]; tablet and down the whole layout is the white card, so the sidebar items join the copy. Hide-before-load CSS lives in Global Custom Code > Basics */
(function () {
  var config = {
    start: 0.5,
    card: { y: '8rem', duration: 1.1 },
    copy: { y: '1.5rem', duration: 0.8, stagger: 0.1, overlap: 0.5 }
  };

  function init() {
    var layout = document.querySelector('[data-article-reveal="layout" i]');
    var card = document.querySelector('[data-article-reveal="card" i]');
    if (!layout || !card || layout.dataset.revealInit) return;
    layout.dataset.revealInit = 'true';

    var sidebar = document.querySelector('[data-article-reveal="sidebar" i]');
    var boxes = [layout, card];

    function show() {
      boxes.forEach(function (el) {
        el.style.visibility = 'visible';
      });
    }

    // No GSAP or reduced motion: never leave the card hidden
    if (!window.gsap || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      show();
      return;
    }

    var stacked = window.matchMedia('(max-width: 991px)').matches;
    var box = stacked ? layout : card;

    var items = Array.prototype.slice.call(card.children);
    if (stacked && sidebar) items = items.concat(Array.prototype.slice.call(sidebar.children));
    items = items.filter(function (el) {
      return getComputedStyle(el).display !== 'none';
    });
    // Follow the visual order (tablet and down reorders intro and Ask AI)
    items.sort(function (a, b) {
      return a.getBoundingClientRect().top - b.getBoundingClientRect().top;
    });

    var tl = gsap.timeline({ paused: true, defaults: { ease: 'power3.out' } });
    tl.set(boxes, { visibility: 'visible' })
      .from(box, {
        y: config.card.y,
        opacity: 0,
        duration: config.card.duration,
        clearProps: 'transform,opacity'
      })
      .from(items, {
        y: config.copy.y,
        opacity: 0,
        duration: config.copy.duration,
        stagger: config.copy.stagger,
        clearProps: 'transform,opacity'
      }, '-=' + config.copy.overlap);

    var inView = box.getBoundingClientRect().top < window.innerHeight;
    if (inView || !window.ScrollTrigger) {
      gsap.delayedCall(config.start, function () {
        tl.play();
      });
    } else {
      gsap.registerPlugin(ScrollTrigger);
      ScrollTrigger.create({
        trigger: box,
        start: 'top 90%',
        once: true,
        onEnter: function () {
          tl.play();
        }
      });
    }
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
