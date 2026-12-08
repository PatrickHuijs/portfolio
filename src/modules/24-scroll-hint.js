/* SCROLL HINT: a small "Keep scrolling" hint that fades in while a pinned part is on screen and fades out before it lets go. The hint's parent is the scroll track (e.g. the Problem sticky title wrap). The script sets [data-state="visible" | "hidden"] on the hint; the fade is a native opacity transition on its class, the visible state lives in the section's hidden embed. Hooks: [data-scroll-hint] */
(function () {
  var config = {
    start: 0.7, // show once the track's top passes this share of the viewport height (just as the hint reaches its spot at the bottom)
    end: 1.15   // hide once the track's bottom comes within this many viewport heights (just before the title lets go)
  };

  function init() {
    var hints = Array.prototype.slice.call(document.querySelectorAll('[data-scroll-hint]'));
    if (!hints.length) return;
    var ticking = false;

    function check() {
      ticking = false;
      var vh = window.innerHeight;
      hints.forEach(function (hint) {
        var track = hint.parentElement;
        if (!track) return;
        var rect = track.getBoundingClientRect();
        var on = rect.top <= vh * config.start && rect.bottom >= vh * config.end;
        var state = on ? 'visible' : 'hidden';
        if (hint.getAttribute('data-state') !== state) hint.setAttribute('data-state', state);
      });
    }

    function request() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(check);
    }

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
