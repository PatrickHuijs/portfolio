/* HOW IT WORKS SKIP: the step list sticks to the top and "Skip this" to the bottom of the screen. Where the two would meet (the section coming into view, or a short screen) Skip this fades out, and it fades back in once there is room. The fade itself is native on the how_skip class (opacity and visibility transition); this only sets the state. Hooks: [data-how="nav"] (the column), [data-how="list"] (step list), [data-how="skip"] (Skip this wrapper, gets data-state="hidden" | "visible"). State CSS lives in the hidden embed at the top of the How it works section */
(function () {
  var config = {
    gap: 1.5 // rem kept free between the list and Skip this
  };

  function init() {
    var nav = document.querySelector('[data-how="nav"]');
    if (!nav) return;
    var list = nav.querySelector('[data-how="list"]');
    var skip = nav.querySelector('[data-how="skip"]');
    if (!list || !skip) return;

    var state = '';
    var ticking = false;

    function check() {
      ticking = false;
      var l = list.getBoundingClientRect();
      var s = skip.getBoundingClientRect();
      // Side menu hidden (tablet and mobile): nothing to do
      if (!s.height) return;
      var rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      var next = s.top < l.bottom + config.gap * rem ? 'hidden' : 'visible';
      if (next !== state) {
        state = next;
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
    check();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
