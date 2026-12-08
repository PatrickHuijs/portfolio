/* SCROLL HINT: small scroll hints that fade in and out. The script sets [data-state="visible" | "hidden"] on each hint; the fade is a native opacity transition on its class, the visible state lives in the problem section's hidden embed. Hooks:
   [data-scroll-hint] (any value but "intro"): "Keep scrolling", shown while its parent (the scroll track, e.g. the Problem sticky title wrap) is pinned on screen; fades out just before the track lets go.
   [data-scroll-hint="intro"]: "Start scrolling", fades in a moment after the page has loaded and fades out as soon as the element in [data-scroll-hint-until] (a CSS selector, e.g. the Problem title wrap) comes into view. */
(function () {
  var config = {
    start: 0.7,  // track hint: show once the track's top passes this share of the viewport height (just as the hint reaches its spot at the bottom)
    end: 1.15,   // track hint: hide once the track's bottom comes within this many viewport heights (just before the title lets go)
    delay: 2000, // intro hint: ms after the page has loaded before it fades in
    until: 0.5   // intro hint: hide once the until element's top passes this share of the viewport height (STICKY TITLE starts its first word at 40%)
  };

  function init() {
    var hints = Array.prototype.slice.call(document.querySelectorAll('[data-scroll-hint]'));
    if (!hints.length) return;
    var ticking = false;
    var introReady = false;

    function setState(hint, on) {
      var state = on ? 'visible' : 'hidden';
      if (hint.getAttribute('data-state') !== state) hint.setAttribute('data-state', state);
    }

    function check() {
      ticking = false;
      var vh = window.innerHeight;
      hints.forEach(function (hint) {
        if ((hint.getAttribute('data-scroll-hint') || '').toLowerCase() === 'intro') {
          var target = null;
          try {
            target = document.querySelector(hint.getAttribute('data-scroll-hint-until'));
          } catch (error) {
            target = null;
          }
          var before = target ? target.getBoundingClientRect().top > vh * config.until : window.scrollY < vh * 0.5;
          setState(hint, introReady && before);
          return;
        }
        var track = hint.parentElement;
        if (!track) return;
        var rect = track.getBoundingClientRect();
        setState(hint, rect.top <= vh * config.start && rect.bottom >= vh * config.end);
      });
    }

    function request() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(check);
    }

    function startIntro() {
      setTimeout(function () {
        introReady = true;
        request();
      }, config.delay);
    }

    if (document.readyState === 'complete') startIntro();
    else window.addEventListener('load', startIntro);

    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request);
    if (window.lenis && typeof window.lenis.on === 'function') window.lenis.on('scroll', request);
    check();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
