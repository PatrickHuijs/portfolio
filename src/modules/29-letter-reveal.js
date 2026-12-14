/* LETTER REVEAL (Approach page): the white letter card slides up from the bottom, then the items inside fade in. Items in view at load fade in one by one right after the card; every item further down fades in on its own when its top reaches 80% of the viewport. Hooks: [data-letter-reveal="card"] on the card, [data-letter-reveal="item"] on each item (also on the Manifesto item component root). Hide-before-load CSS lives in Global Custom Code > Basics */
(function () {
  var config = {
    start: 0.5,
    card: { y: '8rem', duration: 1.1 },
    item: { y: '1.5rem', duration: 0.8, stagger: 0.12, overlap: 0.5 },
    trigger: 'top 80%'
  };

  function show(els) {
    els.forEach(function (el) {
      el.style.visibility = 'visible';
    });
  }

  function init() {
    var card = document.querySelector('[data-letter-reveal="card" i]');
    if (!card || card.dataset.letterRevealInit) return;
    card.dataset.letterRevealInit = 'true';

    var items = Array.prototype.slice.call(card.querySelectorAll('[data-letter-reveal="item" i]')).filter(function (el) {
      return getComputedStyle(el).display !== 'none';
    });

    // No GSAP or reduced motion: never leave anything hidden
    if (!window.gsap || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      show([card].concat(items));
      return;
    }

    var hasST = !!window.ScrollTrigger;
    if (hasST) gsap.registerPlugin(ScrollTrigger);

    // Split before anything moves: items in view at load join the card timeline, the rest wait for their own trigger
    var fold = window.innerHeight * 0.8;
    var first = [];
    var later = [];
    items.forEach(function (el) {
      if (!hasST || el.getBoundingClientRect().top < fold) {
        first.push(el);
      } else {
        later.push(el);
      }
    });

    // The card moves while it slides in, so the item triggers are measured again once it has landed
    var tl = gsap.timeline({
      paused: true,
      defaults: { ease: 'power3.out' },
      onComplete: function () {
        if (hasST) ScrollTrigger.refresh();
      }
    });
    tl.set(card, { visibility: 'visible' }).from(card, {
      y: config.card.y,
      opacity: 0,
      duration: config.card.duration,
      clearProps: 'transform,opacity'
    });
    if (first.length) {
      tl.set(first, { visibility: 'visible' }, '-=' + config.item.overlap).from(first, {
        y: config.item.y,
        opacity: 0,
        duration: config.item.duration,
        stagger: config.item.stagger,
        clearProps: 'transform,opacity'
      }, '<');
    }

    var cardInView = card.getBoundingClientRect().top < window.innerHeight;
    if (cardInView || !hasST) {
      gsap.delayedCall(config.start, function () {
        tl.play();
      });
    } else {
      ScrollTrigger.create({
        trigger: card,
        start: 'top 90%',
        once: true,
        onEnter: function () {
          tl.play();
        }
      });
    }

    later.forEach(function (el) {
      gsap.set(el, { visibility: 'visible', opacity: 0, y: config.item.y });
      ScrollTrigger.create({
        trigger: el,
        start: config.trigger,
        once: true,
        onEnter: function () {
          gsap.to(el, {
            opacity: 1,
            y: 0,
            duration: config.item.duration,
            ease: 'power3.out',
            clearProps: 'transform,opacity'
          });
        }
      });
    });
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
