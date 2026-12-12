/* ARTICLE FADE (blog template): the hero items that have no animation of their own (back link, meta row, author) and the sidebar items (contents, Ask AI, TL;DR) fade in, one by one. The hero title has its own blur reveal (text split) and the article card its own slide (article reveal), so they are not touched here. Hooks: [data-article-fade="hero|side"] on each item. Side items only fade on desktop; tablet and down they join the article reveal as part of the white card. Hide-before-load CSS lives in Global Custom Code > Basics */
(function () {
  var config = {
    hero: { delay: 0.1, duration: 0.9, stagger: 0.12 },
    side: { delay: 0.6, duration: 0.9, stagger: 0.12 },
    wait: 1000
  };

  function visible(el) {
    return getComputedStyle(el).display !== 'none';
  }

  function show(items) {
    items.forEach(function (el) {
      el.style.visibility = 'visible';
    });
  }

  // Lazy images (the author avatar) must be decoded before the fade starts, so they never pop in afterwards
  function imagesReady(items) {
    var pending = [];
    items.forEach(function (el) {
      Array.prototype.forEach.call(el.querySelectorAll('img'), function (img) {
        if (img.loading === 'lazy') img.loading = 'eager';
        if (img.complete && img.naturalWidth) return;
        pending.push(
          new Promise(function (resolve) {
            img.addEventListener('load', resolve, { once: true });
            img.addEventListener('error', resolve, { once: true });
          })
        );
      });
    });
    if (!pending.length) return Promise.resolve();
    return Promise.race([
      Promise.all(pending),
      new Promise(function (resolve) {
        setTimeout(resolve, config.wait);
      })
    ]);
  }

  function reveal(group, items) {
    var settings = config[group];
    // A CSS opacity transition on an item (e.g. the back link hover) would fight the tween, so it is off while fading
    items.forEach(function (el) {
      el.style.transition = 'none';
    });
    var tl = gsap.timeline({
      paused: true,
      onComplete: function () {
        items.forEach(function (el) {
          el.style.removeProperty('transition');
        });
      }
    });
    tl.set(items, { visibility: 'visible' }).from(items, {
      opacity: 0,
      duration: settings.duration,
      stagger: settings.stagger,
      ease: 'power2.out',
      clearProps: 'opacity'
    });

    var inView = items[0].getBoundingClientRect().top < window.innerHeight;
    if (inView || !window.ScrollTrigger) {
      gsap.delayedCall(settings.delay, function () {
        tl.play();
      });
    } else {
      gsap.registerPlugin(ScrollTrigger);
      ScrollTrigger.create({
        trigger: items[0],
        start: 'top 90%',
        once: true,
        onEnter: function () {
          tl.play();
        }
      });
    }
  }

  function init() {
    var all = Array.prototype.slice.call(document.querySelectorAll('[data-article-fade]'));
    if (!all.length || document.documentElement.dataset.articleFadeInit) return;
    document.documentElement.dataset.articleFadeInit = 'true';

    var stacked = window.matchMedia('(max-width: 991px)').matches;
    var groups = { hero: [], side: [] };
    all.forEach(function (el) {
      var group = (el.getAttribute('data-article-fade') || '').trim().toLowerCase();
      if (!groups[group] || !visible(el)) return;
      // Tablet and down the sidebar is part of the article card, which has its own reveal
      if (group === 'side' && stacked) return;
      groups[group].push(el);
    });

    var items = groups.hero.concat(groups.side);

    // No GSAP or reduced motion: never leave anything hidden
    if (!window.gsap || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      show(all);
      return;
    }

    imagesReady(items).then(function () {
      ['hero', 'side'].forEach(function (group) {
        if (groups[group].length) reveal(group, groups[group]);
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
