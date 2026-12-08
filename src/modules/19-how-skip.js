/* HOW IT WORKS SKIP: the step list sticks to the top and "Skip this" to the bottom of the screen. As the two get close (the section coming into view, or a short screen) Skip this fades out with the scroll, so it is fully gone before it could touch the list, even when scrolling fast; it fades back in the same way. Opacity follows the distance each frame (no timed transition, so it can never lag behind). Hooks: [data-how="nav"] (the column), [data-how="list"] (step list), [data-how="skip"] (Skip this wrapper, gets data-state="hidden" | "visible" and an inline opacity). State CSS (visibility, pointer events) lives in the hidden embed at the top of the How it works section */
(function () {
  var config = {
    gap: 1, // rem: Skip this is fully gone at this distance from the list
    fade: 6 // rem: distance over which it fades from 1 to 0
  };

  function init() {
    var nav = document.querySelector('[data-how="nav"]');
    if (!nav) return;
    var list = nav.querySelector('[data-how="list"]');
    var skip = nav.querySelector('[data-how="skip"]');
    if (!list || !skip) return;

    var state = '';
    var opacity = -1;
    var ticking = false;

    function check() {
      ticking = false;
      var l = list.getBoundingClientRect();
      var s = skip.getBoundingClientRect();
      // Side menu hidden (tablet and mobile): nothing to do
      if (!s.height) return;
      var rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      var distance = s.top - l.bottom - config.gap * rem;
      var next = Math.max(0, Math.min(1, distance / (config.fade * rem)));
      next = Math.round(next * 100) / 100;
      if (next !== opacity) {
        opacity = next;
        skip.style.opacity = String(opacity);
      }
      var nextState = opacity === 0 ? 'hidden' : 'visible';
      if (nextState !== state) {
        state = nextState;
        skip.setAttribute('data-state', state);
      }
    }

    function request() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(check);
    }

    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request);
    if (window.lenis && typeof window.lenis.on === 'function') window.lenis.on('scroll', check);
    check();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
