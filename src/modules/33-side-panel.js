/* SIDE PANEL: a button opens a white panel that slides in from the right while the page behind it darkens, with the timing of the nav menu. The blocks inside come up one by one. Used for "Project details" on the case pages. Closes on the cross, Escape or a click next to the panel; focus moves into the panel and back to the button. Hooks: [data-panel="open"] on the button, with aria-controls = the id of the panel; around the panel [data-panel="wrap"] with [data-panel="overlay"] and [data-panel="tile"] (the panel itself, carries the id), inside it [data-panel="close"] and [data-panel="body"] (scrolls; its direct children are the blocks). Closed state lives in Global Custom Code > Case panel. In the Designer the panel sits open below the page, so it can be edited. Without GSAP or with reduced motion it opens and closes at once */
(function () {
  var config = {
    open: 0.7,      // seconds for the panel to slide in
    close: 0.7,
    ease: bezier(0.5, 0.5, 0, 1), // same curve as the nav menu
    first: 0.2,     // seconds after the click before the first block comes up
    items: 0.8,     // seconds per block
    stagger: 0.07,  // seconds between blocks
    rise: 32        // px each block travels up
  };

  /* A CSS cubic-bezier as a GSAP easing function */
  function bezier(x1, y1, x2, y2) {
    function at(t, a, b) {
      return 3 * a * t * (1 - t) * (1 - t) + 3 * b * t * t * (1 - t) + t * t * t;
    }
    return function (x) {
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      var low = 0;
      var high = 1;
      var t = x;
      for (var i = 0; i < 24; i++) {
        if (at(t, x1, x2) < x) low = t;
        else high = t;
        t = (low + high) / 2;
      }
      return at(t, y1, y2);
    };
  }

  function part(root, name) {
    return root.querySelector('[data-panel="' + name + '" i]');
  }

  function setup(button) {
    var tile = document.getElementById(button.getAttribute('aria-controls') || '');
    var wrap = tile ? tile.closest('[data-panel="wrap" i]') : null;
    if (!wrap || button.dataset.panelReady) return;
    button.dataset.panelReady = 'true';

    var overlay = part(wrap, 'overlay');
    var body = part(tile, 'body');
    var blocks = body ? Array.prototype.slice.call(body.children) : [];
    var gsap = window.gsap;
    var still = window.matchMedia('(prefers-reduced-motion: reduce)');
    var isOpen = false;
    var shown = false;
    var timeline = null;

    function time(seconds) {
      return still.matches ? 0 : seconds;
    }

    // How far the panel has to move to be fully off screen, its margin included
    function away() {
      return window.innerWidth - tile.offsetLeft + 1;
    }

    function open() {
      if (isOpen) return;
      isOpen = true;
      button.setAttribute('aria-expanded', 'true');
      wrap.setAttribute('data-state', 'open');
      if (window.lenis) window.lenis.stop();
      if (gsap) {
        if (timeline) timeline.kill();
        if (!shown) {
          shown = true;
          if (body) body.scrollTop = 0;
          gsap.set(tile, { x: away() });
          if (overlay) gsap.set(overlay, { opacity: 0 });
          gsap.set(blocks, { y: config.rise, opacity: 0 });
        }
        timeline = gsap.timeline();
        if (overlay) timeline.to(overlay, { opacity: 1, duration: time(config.open), ease: config.ease }, 0);
        timeline.to(tile, { x: 0, duration: time(config.open), ease: config.ease }, 0);
        timeline.to(blocks, {
          y: 0, opacity: 1, duration: time(config.items), ease: 'power3.out', stagger: time(config.stagger)
        }, time(config.first));
      }
      tile.focus({ preventScroll: true });
    }

    function closed() {
      wrap.setAttribute('data-state', 'closed');
      shown = false;
    }

    function close() {
      if (!isOpen) return;
      isOpen = false;
      button.setAttribute('aria-expanded', 'false');
      if (window.lenis) window.lenis.start();
      button.focus({ preventScroll: true });
      if (!gsap) {
        closed();
        return;
      }
      if (timeline) timeline.kill();
      timeline = gsap.timeline({ onComplete: closed });
      if (overlay) timeline.to(overlay, { opacity: 0, duration: time(config.close), ease: config.ease }, 0);
      timeline.to(tile, { x: away(), duration: time(config.close), ease: config.ease }, 0);
    }

    button.addEventListener('click', open);
    if (overlay) overlay.addEventListener('click', close);
    Array.prototype.forEach.call(tile.querySelectorAll('[data-panel="close" i]'), function (cross) {
      cross.addEventListener('click', close);
    });

    document.addEventListener('keydown', function (event) {
      if (!isOpen) return;
      if (event.key === 'Escape') {
        close();
        return;
      }
      if (event.key !== 'Tab') return;
      // Keep the focus inside the panel. Empty links are hidden and can't take focus
      var stops = Array.prototype.filter.call(tile.querySelectorAll('a[href], button:not([disabled])'), function (el) {
        return el.offsetParent !== null;
      });
      if (!stops.length) return;
      var first = stops[0];
      var last = stops[stops.length - 1];
      var at = document.activeElement;
      if (event.shiftKey && (at === first || at === tile)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (at === last || !tile.contains(at))) {
        event.preventDefault();
        first.focus();
      }
    });

    // Browser back to a cached page: start with a closed panel
    window.addEventListener('pageshow', function (event) {
      if (event.persisted && isOpen) close();
    });
  }

  function init() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-panel="open" i]'), setup);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
