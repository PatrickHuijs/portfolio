/* STICKY TITLE (based on Osmo Supply: Sticky Title Scroll Effect): stacked headings in a sticky container appear word by word while scrolling, each word sliding in from the left and fading from blurred to sharp (same motion as the blog H1). Every heading except the last disappears again from the end before the next one comes in. Hooks: [data-sticky-title="wrap"] (tall scroll area holding a sticky container), [data-sticky-title="heading"] (the heading itself, or a wrapper around a Heading component). All headings are hidden by the CSS in Global Custom Code > Basics until this script has split them, so the first heading does not flash on load */
(function () {
  var config = {
    revealDuration: 0.7,
    fadeOutDuration: 0.7,
    overlapOffset: 0.15,
    slide: '0.5em',
    blur: 'blur(12px)',
    start: 'top 40%',
    end: 'bottom bottom'
  };

  function initStickyTitleScroll() {
    var wraps = document.querySelectorAll('[data-sticky-title="wrap" i]');
    if (!wraps.length) return;

    // No libraries: never leave the headings hidden (the CSS hides them until this script runs)
    if (!window.gsap || !window.ScrollTrigger || !window.SplitText) {
      document.querySelectorAll('[data-sticky-title="heading" i]').forEach(function (heading) {
        heading.style.visibility = 'visible';
      });
      return;
    }

    gsap.registerPlugin(ScrollTrigger, SplitText);

    wraps.forEach(function (wrap) {
      if (wrap.dataset.stickyTitleInit) return;
      wrap.dataset.stickyTitleInit = 'true';

      var headings = Array.prototype.slice.call(wrap.querySelectorAll('[data-sticky-title="heading" i]'));

      var masterTl = gsap.timeline({
        scrollTrigger: {
          trigger: wrap,
          start: config.start,
          end: config.end,
          scrub: true
        }
      });

      headings.forEach(function (heading, index) {
        // Split the heading itself, or the heading inside a wrapper (Heading component)
        var target = heading.matches('h1, h2, h3, h4, h5, h6, p')
          ? heading
          : (heading.querySelector('h1, h2, h3, h4, h5, h6, p') || heading);

        // Save original heading content for screen readers
        target.setAttribute('aria-label', target.textContent);

        var split = new SplitText(target, { type: 'words', wordsClass: 'word' });

        // Safari cuts a blurred word off at its own box (tight line height: the bottom of g, p, y). Give the box room, the negative margin keeps the layout the same
        gsap.set(split.words, { padding: '0.3em 0.1em', margin: '-0.3em -0.1em' });

        // Hide all the separate words from screen readers
        split.words.forEach(function (word) {
          word.setAttribute('aria-hidden', 'true');
        });

        // Reset visibility on the stacked headings
        gsap.set(heading, { visibility: 'visible' });

        // Words slide in from the left and fade from blurred to sharp, one by one
        var headingTl = gsap.timeline();
        headingTl.from(split.words, {
          opacity: 0,
          x: '-' + config.slide,
          filter: config.blur,
          ease: 'power3.out',
          stagger: { amount: config.revealDuration, from: 'start' },
          duration: config.revealDuration
        });

        // Every heading except the last one blurs out again, last word first
        if (index < headings.length - 1) {
          headingTl.to(split.words, {
            opacity: 0,
            x: config.slide,
            filter: config.blur,
            ease: 'power3.in',
            stagger: { amount: config.fadeOutDuration, from: 'end' },
            duration: config.fadeOutDuration
          });
        }

        // Overlap the start of the next heading's fade-in a little
        if (index === 0) {
          masterTl.add(headingTl);
        } else {
          masterTl.add(headingTl, '-=' + config.overlapOffset);
        }
      });
    });
  }

  function start() {
    var fonts = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    fonts.then(initStickyTitleScroll);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
