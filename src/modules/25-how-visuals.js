/* HOW IT WORKS VISUALS: each step visual plays once when it scrolls into view (a bit later on mobile). The floating cards rise in one after the other, then the details move (score rings spin in, bars fill from the left, checks tick one by one while their lines brighten), small tags and dots pop in last, and the cursor glides in from the side it sits on. Hooks: [data-how-visual] on the visual root (one per step), [data-how-anim] inside it: "card" | "ring" | "bar" | "check" | "item" | "pop" | "cursor". Bars grow from the left: transform-origin is set on the .how-visual_bar-fill class. Without GSAP or with reduced motion everything shows as is */
(function () {
  var config = {
    start: 'top 75%',
    startMobile: 'top 60%', // below 768px (mobile landscape and portrait) the visual plays a bit later
    mobile: 767,
    card: { yPercent: 12, scale: 0.96, duration: 0.7, stagger: 0.45, at: 0.15, ease: 'power3.out' },
    ring: { scale: 0.6, rotation: -120, duration: 0.8, stagger: 0.12, at: 0.55, ease: 'power3.out' },
    bar: { duration: 0.9, stagger: 0.12, at: 0.65, ease: 'power3.out' },
    check: { scale: 0.4, duration: 0.45, stagger: 0.18, at: 0.7, ease: 'back.out(2)' },
    item: { opacity: 0.35, duration: 0.45, stagger: 0.18, at: 0.7, ease: 'power1.out' },
    pop: { scale: 0.6, duration: 0.5, stagger: 0.1, overlap: 0.2, ease: 'back.out(2)' },
    cursor: { xPercent: 60, yPercent: 90, duration: 1.1, at: 0.4, ease: 'power3.inOut' }
  };

  function all(root, name) {
    return Array.prototype.slice.call(root.querySelectorAll('[data-how-anim="' + name + '" i]'));
  }

  // The cursor comes in from the right when it sits on the right half of the visual, otherwise from the left
  function cursorSide(root, cursor) {
    var r = root.getBoundingClientRect();
    var c = cursor.getBoundingClientRect();
    if (!r.width) return 1;
    return c.left - r.left > r.width / 2 ? 1 : -1;
  }

  function build(root) {
    var cards = all(root, 'card');
    var rings = all(root, 'ring');
    var bars = all(root, 'bar');
    var checks = all(root, 'check');
    var items = all(root, 'item');
    var pops = all(root, 'pop');
    var cursors = all(root, 'cursor');

    var tl = gsap.timeline({
      scrollTrigger: {
        trigger: root,
        start: function () { return window.innerWidth <= config.mobile ? config.startMobile : config.start; },
        toggleActions: 'play none none none'
      }
    });

    if (cards.length) {
      tl.fromTo(cards,
        { opacity: 0, yPercent: config.card.yPercent, scale: config.card.scale },
        { opacity: 1, yPercent: 0, scale: 1, duration: config.card.duration, stagger: config.card.stagger, ease: config.card.ease, clearProps: 'transform,opacity' },
        config.card.at);
    }
    if (rings.length) {
      tl.fromTo(rings,
        { opacity: 0, scale: config.ring.scale, rotation: config.ring.rotation },
        { opacity: 1, scale: 1, rotation: 0, duration: config.ring.duration, stagger: config.ring.stagger, ease: config.ring.ease, clearProps: 'transform,opacity' },
        config.ring.at);
    }
    if (bars.length) {
      tl.fromTo(bars,
        { scaleX: 0 },
        { scaleX: 1, duration: config.bar.duration, stagger: config.bar.stagger, ease: config.bar.ease, clearProps: 'transform' },
        config.bar.at);
    }
    if (checks.length) {
      tl.fromTo(checks,
        { opacity: 0, scale: config.check.scale },
        { opacity: 1, scale: 1, duration: config.check.duration, stagger: config.check.stagger, ease: config.check.ease, clearProps: 'transform,opacity' },
        config.check.at);
    }
    if (items.length) {
      tl.fromTo(items,
        { opacity: config.item.opacity },
        { opacity: 1, duration: config.item.duration, stagger: config.item.stagger, ease: config.item.ease, clearProps: 'opacity' },
        config.item.at);
    }
    cursors.forEach(function (cursor) {
      var side = cursorSide(root, cursor);
      tl.fromTo(cursor,
        { opacity: 0, xPercent: config.cursor.xPercent * side, yPercent: config.cursor.yPercent },
        { opacity: 1, xPercent: 0, yPercent: 0, duration: config.cursor.duration, ease: config.cursor.ease, clearProps: 'transform,opacity' },
        config.cursor.at);
    });
    if (pops.length) {
      tl.fromTo(pops,
        { opacity: 0, scale: config.pop.scale },
        { opacity: 1, scale: 1, duration: config.pop.duration, stagger: config.pop.stagger, ease: config.pop.ease, clearProps: 'transform,opacity' },
        '>-' + config.pop.overlap);
    }
  }

  function init() {
    if (!window.gsap || !window.ScrollTrigger) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    gsap.registerPlugin(ScrollTrigger);
    gsap.utils.toArray('[data-how-visual]').forEach(build);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
