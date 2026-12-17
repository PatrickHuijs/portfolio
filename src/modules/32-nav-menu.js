/* NAV MENU: a white tile appears around the plus and grows out of it into the menu panel while the plus turns into a cross (timing and curve after Osmo's Scaling Hamburger Navigation). The content is already in place and doesn't scale: the tile uncovers it and the items slide up one by one. Solutions and Resources open a submenu: their plus rolls to the right edge, turns into a cross on the way, and the pages slide up below it. Closes on the cross, Escape, a click outside the panel or a click on a link. Hooks, all inside [data-nav="bar"]: [data-menu="toggle"] (the plus button), [data-menu="wrap"] (as large as the open panel) with [data-menu="bg"] (the white tile: colour, radius and shadow are native) and [data-menu="panel"] (the content) on top of each other, [data-menu="spot"] (empty box in the panel header where the cross ends up), [data-menu="list"] and [data-menu="footer"] (their top padding shrinks a little while a submenu is open), [data-menu="reveal"] (each line that slides up, inside a clipping mask), [data-menu="line"], [data-menu="sub-toggle"] with aria-controls pointing to a [data-menu="sub"], [data-menu="plus"] inside the sub-toggle, [data-menu="sub-reveal"] (each submenu line). Closed states live in Global Custom Code > Nav. Speeds can be set per Nav with the component properties in the group Menu animation, which end up as data-menu-* attributes on the toggle (see tune); empty or wrong values fall back to the config. Without GSAP or with reduced motion it opens and closes at once */
(function () {
  var config = {
    open: 0.7,          // seconds for the tile to grow into the panel
    close: 0.7,
    ease: bezier(0.5, 0.5, 0, 1), // quick start, long soft landing
    first: 0.2,         // seconds after the click before the first item slides up
    items: 0.8,         // seconds per item sliding up
    stagger: 0.07,      // seconds between items
    pad: 0.4,           // room between the plus and the edge of the tile it starts from, as a share of the button size
    fade: 0.15,         // seconds for the tile to appear around the plus
    turn: 135,          // degrees the nav plus turns into a cross
    roll: 0.8,          // seconds for a submenu plus to roll to the right
    rolls: 1,           // full turns while rolling, before the last 45 degrees
    tighten: { list: 0.72, footer: 0.53 } // share of the top padding left while a submenu is open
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

  function all(root, name) {
    return Array.prototype.slice.call(root.querySelectorAll('[data-menu="' + name + '" i]'));
  }

  function init() {
    var nav = document.querySelector('[data-nav="bar" i]');
    if (!nav || nav.dataset.menuReady) return;
    var toggle = all(nav, 'toggle')[0];
    var panel = all(nav, 'panel')[0];
    if (!toggle || !panel || !all(nav, 'wrap')[0] || !all(nav, 'bg')[0]) return;
    nav.dataset.menuReady = 'true';

    /* Speeds from the component properties; a comma works as a decimal point too */
    function tune(key, name) {
      var value = parseFloat((toggle.getAttribute('data-menu-' + name) || '').trim().replace(',', '.'));
      if (!isNaN(value) && value >= 0 && value <= 10) config[key] = value;
    }
    tune('open', 'open');
    tune('close', 'close');
    tune('first', 'first');
    tune('items', 'items');
    tune('stagger', 'stagger');
    tune('roll', 'sub');
    // Easing: four numbers as in a CSS cubic-bezier, or a GSAP name such as power2.out
    var easing = (toggle.getAttribute('data-menu-ease') || '').trim();
    var numbers = (easing.match(/-?\d*\.?\d+/g) || []).map(Number);
    if (numbers.length === 4 && numbers[0] >= 0 && numbers[0] <= 1 && numbers[2] >= 0 && numbers[2] <= 1) {
      config.ease = bezier(numbers[0], numbers[1], numbers[2], numbers[3]);
    } else if (easing && window.gsap && typeof window.gsap.parseEase(easing) === 'function') {
      config.ease = easing;
    }

    var wrap = all(nav, 'wrap')[0];
    var bg = all(nav, 'bg')[0];
    var overlay = all(nav, 'overlay')[0];
    var spot = all(panel, 'spot')[0];
    var reveals = all(panel, 'reveal');
    var line = all(panel, 'line')[0];
    var footer = all(panel, 'footer')[0];
    var list = all(panel, 'list')[0];
    var icon = toggle.querySelector('svg');
    var gsap = window.gsap;
    var still = window.matchMedia('(prefers-reduced-motion: reduce)');
    var isOpen = false;
    var timeline = null;
    // grow: 0 = tile around the plus, 1 = full panel. show: opacity of the tile
    var state = { grow: 0, show: 0 };
    var radius = '0px';
    var shown = false;

    var subs = all(panel, 'sub-toggle').map(function (button) {
      var target = document.getElementById(button.getAttribute('aria-controls'));
      return target ? { button: button, target: target, plus: all(button, 'plus')[0], lines: all(target, 'sub-reveal'), open: false } : null;
    }).filter(Boolean);

    function time(seconds) {
      return still.matches ? 0 : seconds;
    }

    /* Submenus */
    function rollDistance(sub) {
      // The cross ends up right below the middle of the cross in the panel header. Centre points, so rotation doesn't matter
      var row = sub.plus.parentElement.getBoundingClientRect();
      var plus = sub.plus.getBoundingClientRect();
      var centre = (plus.left + plus.right) / 2 - gsap.getProperty(sub.plus, 'x');
      return row.right - (spot ? spot.offsetWidth : plus.width) / 2 - centre;
    }

    function tighten(on) {
      if (!gsap) return;
      [[list, config.tighten.list], [footer, config.tighten.footer]].forEach(function (pair) {
        var el = pair[0];
        if (!el) return;
        var inline = el.style.paddingTop;
        el.style.paddingTop = '';
        var full = parseFloat(window.getComputedStyle(el).paddingTop) || 0;
        el.style.paddingTop = inline;
        gsap.to(el, {
          paddingTop: on ? full * pair[1] : full,
          duration: time(config.roll), ease: config.ease, overwrite: 'auto',
          onComplete: function () { if (!on) el.style.paddingTop = ''; }
        });
      });
    }

    function setSub(sub, on, instant) {
      if (sub.open === on) return;
      sub.open = on;
      sub.button.setAttribute('aria-expanded', on ? 'true' : 'false');
      if (!gsap) {
        sub.target.setAttribute('data-state', on ? 'open' : 'closed');
        return;
      }
      var duration = instant ? 0 : time(config.roll);
      gsap.killTweensOf([sub.target, sub.plus].concat(sub.lines));
      if (on) {
        if (!sub.target.style.height) gsap.set(sub.target, { height: 0 });
        sub.target.setAttribute('data-state', 'open');
        gsap.to(sub.target, { height: 'auto', duration: duration, ease: config.ease });
        gsap.fromTo(sub.lines, { yPercent: 130 }, {
          yPercent: 0, duration: time(config.items), ease: 'power3.out', stagger: time(config.stagger), delay: duration * 0.45
        });
      } else {
        gsap.to(sub.target, {
          height: 0, duration: duration, ease: config.ease,
          onComplete: function () {
            sub.target.setAttribute('data-state', 'closed');
            sub.target.style.height = '';
          }
        });
      }
      if (sub.plus) {
        gsap.to(sub.plus, {
          x: on ? rollDistance(sub) : 0,
          rotation: on ? config.rolls * 360 + 45 : 0,
          duration: duration, ease: config.ease
        });
      }
    }

    function toggleSub(sub) {
      var on = !sub.open;
      subs.forEach(function (other) { if (other !== sub) setSub(other, false); });
      setSub(sub, on);
      tighten(on);
    }

    function resetSubs() {
      subs.forEach(function (sub) { setSub(sub, false, true); });
      [list, footer].forEach(function (el) {
        if (!el) return;
        if (gsap) gsap.killTweensOf(el, 'paddingTop');
        el.style.paddingTop = '';
      });
    }

    /* Panel */
    // Where the button is without its current move, so it is right at every screen size
    function buttonHome() {
      var box = toggle.getBoundingClientRect();
      var x = gsap.getProperty(toggle, 'x');
      var y = gsap.getProperty(toggle, 'y');
      return { left: box.left - x, right: box.right - x, top: box.top - y, bottom: box.bottom - y, width: box.width };
    }

    function buttonOffset() {
      var home = buttonHome();
      var target = spot.getBoundingClientRect();
      return {
        x: (target.left + target.right - home.left - home.right) / 2,
        y: (target.top + target.bottom - home.top - home.bottom) / 2
      };
    }

    // The tile lies between a square around the plus and the full panel; the content is clipped to exactly the same shape
    function draw() {
      var full = wrap.getBoundingClientRect();
      var home = buttonHome();
      var pad = home.width * config.pad;
      var left = 1 - state.grow;
      var inset = [
        (home.top - pad - full.top) * left,
        (full.right - home.right - pad) * left,
        (full.bottom - home.bottom - pad) * left,
        (home.left - pad - full.left) * left
      ].map(function (value) { return value.toFixed(2) + 'px'; });
      bg.style.top = inset[0];
      bg.style.right = inset[1];
      bg.style.bottom = inset[2];
      bg.style.left = inset[3];
      bg.style.opacity = state.show;
      panel.style.clipPath = 'inset(' + inset.join(' ') + ' round ' + radius + ')';
      toggle.setAttribute('data-state', state.show > 0.5 ? 'open' : 'closed');
    }

    // Fully open: back to the native styles, so the tile follows when a submenu changes the height
    function settle() {
      ['top', 'right', 'bottom', 'left'].forEach(function (side) { bg.style[side] = ''; });
      panel.style.clipPath = '';
    }

    function fadeOverlay(seconds) {
      // The page darkens in step with the panel
      if (overlay) overlay.style.transitionDuration = seconds + 's';
    }

    function open() {
      if (isOpen) return;
      isOpen = true;
      fadeOverlay(config.open);
      toggle.setAttribute('aria-expanded', 'true');
      panel.setAttribute('data-state', 'open');
      bg.setAttribute('data-state', 'open');
      if (!gsap) {
        toggle.setAttribute('data-state', 'open');
        return;
      }
      if (timeline) timeline.kill();
      if (!shown) {
        shown = true;
        radius = window.getComputedStyle(panel).borderTopLeftRadius || '0px';
        panel.scrollTop = 0;
        gsap.set(reveals, { yPercent: 130 });
        if (line) gsap.set(line, { scaleX: 0 });
        if (footer) gsap.set(footer, { autoAlpha: 0, y: 24 });
        panel.style.opacity = '';
        state.grow = 0;
        state.show = 0;
        draw();
      }
      var to = spot ? buttonOffset() : { x: 0, y: 0 };
      timeline = gsap.timeline();
      timeline.to(state, { show: 1, duration: time(config.fade), ease: 'none' }, 0);
      timeline.to(state, { grow: 1, duration: time(config.open), ease: config.ease, onUpdate: draw, onComplete: settle }, 0);
      timeline.to(panel, { opacity: 1, duration: time(config.fade) }, 0);
      timeline.to(toggle, { x: to.x, y: to.y, duration: time(config.open), ease: config.ease }, 0);
      timeline.to(icon, { rotation: config.turn, duration: time(config.open), ease: config.ease }, 0);
      timeline.to(reveals, { yPercent: 0, duration: time(config.items), ease: 'power3.out', stagger: time(config.stagger) }, time(config.first));
      if (line) timeline.to(line, { scaleX: 1, duration: time(config.items), ease: 'power3.out' }, time(config.first + reveals.length * config.stagger));
      if (footer) timeline.to(footer, { autoAlpha: 1, y: 0, duration: time(config.items), ease: 'power3.out' }, time(config.first + (reveals.length + 1) * config.stagger));
    }

    function closed() {
      toggle.setAttribute('data-state', 'closed');
      panel.setAttribute('data-state', 'closed');
      bg.setAttribute('data-state', 'closed');
      settle();
      panel.style.opacity = '';
      bg.style.opacity = '';
      shown = false;
      resetSubs();
    }

    function close() {
      if (!isOpen) return;
      isOpen = false;
      fadeOverlay(config.close);
      toggle.setAttribute('aria-expanded', 'false');
      if (!gsap) {
        closed();
        return;
      }
      if (timeline) timeline.kill();
      timeline = gsap.timeline({ onComplete: closed });
      timeline.to(panel, { opacity: 0, duration: time(config.close * 0.5), ease: 'power1.out' }, 0);
      timeline.to(state, { grow: 0, duration: time(config.close), ease: config.ease, onUpdate: draw }, 0);
      // The tile is back around the plus and fades out there
      timeline.to(state, { show: 0, duration: time(config.fade), ease: 'none', onUpdate: draw }, time(config.close - config.fade * 0.5));
      timeline.to([toggle], { x: 0, y: 0, duration: time(config.close), ease: config.ease }, 0);
      timeline.to(icon, { rotation: 0, duration: time(config.close), ease: config.ease }, 0);
    }

    if (gsap) gsap.set(icon, { transformOrigin: '50% 50%' });

    toggle.addEventListener('click', function () {
      if (isOpen) close();
      else open();
    });

    subs.forEach(function (sub) {
      sub.button.addEventListener('click', function () { toggleSub(sub); });
    });

    panel.addEventListener('click', function (event) {
      var link = event.target.closest ? event.target.closest('a') : null;
      if (!link) return;
      // Pages that don't exist yet have an empty link
      if ((link.getAttribute('href') || '#') === '#') {
        event.preventDefault();
        return;
      }
      close();
    });

    document.addEventListener('keydown', function (event) {
      if (event.key !== 'Escape' || !isOpen) return;
      close();
      toggle.focus();
    });

    document.addEventListener('pointerdown', function (event) {
      if (!isOpen || panel.contains(event.target) || toggle.contains(event.target)) return;
      close();
    });

    window.addEventListener('resize', function () {
      if (!isOpen || !gsap || (timeline && timeline.isActive())) return;
      if (spot) gsap.set(toggle, buttonOffset());
      subs.forEach(function (sub) {
        if (sub.open && sub.plus) gsap.set(sub.plus, { x: rollDistance(sub) });
      });
    });

    // Browser back to a cached page: start with a closed menu
    window.addEventListener('pageshow', function (event) {
      if (event.persisted && isOpen) close();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
