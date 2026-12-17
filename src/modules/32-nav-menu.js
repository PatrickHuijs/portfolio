/* NAV MENU: the plus in the nav turns into a cross and the menu panel scales out from the top right corner; its items slide up one by one. Solutions and Resources open a submenu: their plus rolls to the right edge, turns into a cross on the way, and the pages slide up below it. Closes on the cross, Escape, a click outside the panel or a click on a link. Hooks, all inside [data-nav="bar"]: [data-menu="toggle"] (the plus button), [data-menu="panel"], [data-menu="spot"] (empty box in the panel header where the cross ends up), [data-menu="list"] and [data-menu="footer"] (their top padding shrinks a little while a submenu is open), [data-menu="reveal"] (each line that slides up, inside a clipping mask), [data-menu="line"], [data-menu="sub-toggle"] with aria-controls pointing to a [data-menu="sub"], [data-menu="plus"] inside the sub-toggle, [data-menu="sub-reveal"] (each submenu line). Closed states live in Global Custom Code > Nav. Speeds can be set per Nav with the component properties in the group Menu animation, which end up as data-menu-* attributes on the toggle (see tune); empty or wrong values fall back to the config. Without GSAP or with reduced motion it opens and closes at once */
(function () {
  var config = {
    open: 1.2,          // seconds for the panel to grow
    openEase: 'power2.inOut', // soft start, soft landing
    first: 0.5,         // seconds after the click before the first item slides up
    close: 0.9,
    ease: 'power2.inOut',
    items: 1,         // seconds per item sliding up
    stagger: 0.09,      // seconds between items
    shadow: 80,         // px around the open panel left unclipped, so its shadow shows
    turn: 135,          // degrees the nav plus turns into a cross
    roll: 1.2,          // seconds for a submenu plus to roll to the right
    rolls: 1,           // full turns while rolling, before the last 45 degrees
    tighten: { list: 0.72, footer: 0.53 } // share of the top padding left while a submenu is open
  };

  function all(root, name) {
    return Array.prototype.slice.call(root.querySelectorAll('[data-menu="' + name + '" i]'));
  }

  function init() {
    var nav = document.querySelector('[data-nav="bar" i]');
    if (!nav || nav.dataset.menuReady) return;
    var toggle = all(nav, 'toggle')[0];
    var panel = all(nav, 'panel')[0];
    if (!toggle || !panel) return;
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
    var easing = (toggle.getAttribute('data-menu-ease') || '').trim();
    if (easing && window.gsap && typeof window.gsap.parseEase(easing) === 'function') {
      config.ease = easing;
      config.openEase = easing;
    }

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
    // Clipped edges of the panel in px. Kept here and not read back from the style: browsers shorten the value, which makes the panel jump
    var clip = { top: 0, right: 0, bottom: 0, left: 0 };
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
    function buttonOffset() {
      // Measured without the current transform, so it is right at every screen size
      var y = gsap.getProperty(toggle, 'y');
      var x = gsap.getProperty(toggle, 'x');
      var a = toggle.getBoundingClientRect();
      var b = spot.getBoundingClientRect();
      return { x: b.left - (a.left - x), y: b.top - (a.top - y) };
    }

    function drawClip() {
      panel.style.clipPath = 'inset(' + clip.top + 'px ' + clip.right + 'px ' + clip.bottom + 'px ' + clip.left + 'px round ' + radius + ')';
      // The icon turns dark exactly while the white panel sits behind it, at any speed
      var box = panel.getBoundingClientRect();
      var button = toggle.getBoundingClientRect();
      var covered = box.left + clip.left <= button.left && box.bottom - clip.bottom >= button.bottom;
      toggle.setAttribute('data-state', covered ? 'open' : 'closed');
    }

    function fadeOverlay(seconds) {
      // The page darkens in step with the panel
      if (overlay) overlay.style.transitionDuration = seconds * 0.75 + 's';
    }

    function open() {
      if (isOpen) return;
      isOpen = true;
      fadeOverlay(config.open);
      toggle.setAttribute('aria-expanded', 'true');
      panel.setAttribute('data-state', 'open');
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
        clip.top = 0;
        clip.right = 0;
        clip.bottom = panel.offsetHeight;
        clip.left = panel.offsetWidth;
        drawClip();
      }
      var to = spot ? buttonOffset() : { x: 0, y: 0 };
      timeline = gsap.timeline();
      timeline.to(clip, { top: -config.shadow, right: -config.shadow, bottom: -config.shadow, left: -config.shadow, duration: time(config.open), ease: config.openEase, onUpdate: drawClip }, 0);
      timeline.to(toggle, { x: to.x, y: to.y, duration: time(config.open), ease: config.openEase }, 0);
      timeline.to(icon, { rotation: config.turn, duration: time(config.open), ease: config.openEase }, 0);
      timeline.to(reveals, { yPercent: 0, duration: time(config.items), ease: 'power3.out', stagger: time(config.stagger) }, time(config.first));
      if (line) timeline.to(line, { scaleX: 1, duration: time(config.items), ease: 'power3.out' }, time(config.first + reveals.length * config.stagger));
      if (footer) timeline.to(footer, { autoAlpha: 1, y: 0, duration: time(config.items), ease: 'power3.out' }, time(config.first + (reveals.length + 1) * config.stagger));
    }

    function closed() {
      toggle.setAttribute('data-state', 'closed');
      panel.setAttribute('data-state', 'closed');
      panel.style.clipPath = '';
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
      timeline.to(clip, { top: 0, right: 0, bottom: panel.offsetHeight, left: panel.offsetWidth, duration: time(config.close), ease: config.ease, onUpdate: drawClip }, 0);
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
