/* SCROLL HINT: small scroll hints that turn into a progress bar. The script sets [data-state="visible" | "hidden"] on each hint and [data-progress="true"] once the visitor scrolls: the text fades out, the dotted line stays and fills from left to right. The hint disappears just before the problem cards come in. Fades are native opacity transitions, the state rules live in the homepage hidden embed "Scroll hints". Hooks:
   [data-scroll-hint="intro"]: "Start scrolling" (desktop), fades in a moment after the page has loaded, or at once when the visitor scrolls. Fills from the top of the page.
   [data-scroll-hint] (any other value): "Keep scrolling" (mobile), shown while its parent (the scroll track, e.g. the Problem sticky title wrap) is pinned on screen. Fills over that track.
   [data-scroll-hint-fill]: the line inside the hint that grows over the dotted line.
   [data-scroll-hint-until] (optional, a CSS selector on the hint): the track whose bottom edge ends the progress; default is the hint's parent. */
(function () {
  var config = {
    start: 0.7,  // track hint: show once the track's top passes this share of the viewport height (just as the hint reaches its spot at the bottom)
    end: 1.12,   // full and gone once the track's bottom comes within this many viewport heights (1 = the cards touch the bottom of the screen)
    delay: 2000, // intro hint: ms after the page has loaded before it fades in
    moved: 8,    // intro hint: px scrolled before the text makes way for the progress bar
    text: 0.12   // track hint: the text makes way once this share of the track is done
  };

  function init() {
    var hints = Array.prototype.slice.call(document.querySelectorAll('[data-scroll-hint]'));
    if (!hints.length) return;
    var ticking = false;
    var introReady = false;

    function set(hint, name, value) {
      if (hint.getAttribute(name) !== value) hint.setAttribute(name, value);
    }

    function findTrack(hint) {
      var selector = hint.getAttribute('data-scroll-hint-until');
      if (!selector) return hint.parentElement;
      try {
        return document.querySelector(selector) || hint.parentElement;
      } catch (error) {
        return hint.parentElement;
      }
    }

    function check() {
      ticking = false;
      var vh = window.innerHeight;
      var y = window.scrollY;
      hints.forEach(function (hint) {
        var intro = (hint.getAttribute('data-scroll-hint') || '').trim().toLowerCase() === 'intro';
        var track = findTrack(hint);
        if (!track) return;
        var rect = track.getBoundingClientRect();
        var from = intro ? 0 : rect.top + y - vh * config.start;
        var to = rect.bottom + y - vh * config.end;
        var progress = to > from ? Math.min(1, Math.max(0, (y - from) / (to - from))) : 1;
        var moving = intro ? y > config.moved : progress > config.text;
        var started = intro ? introReady || moving : y >= from;

        set(hint, 'data-state', started && progress < 1 ? 'visible' : 'hidden');
        set(hint, 'data-progress', moving ? 'true' : 'false');
        hint.querySelectorAll('[data-scroll-hint-fill]').forEach(function (fill) {
          fill.style.transform = 'scaleX(' + progress.toFixed(4) + ')';
        });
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
    check();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
