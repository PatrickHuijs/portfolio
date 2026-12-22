/* TEXT SPLIT: heading reveals. Hooks: [data-split-reveal="blur|lines|words|chars"] (Heading component > Animation prop; "none" or empty = off), legacy [data-split="heading"] (default lines). Headings inside [data-footer-parallax="wrap"] start on the footer's position (config.footer). blur = words slide in from the left and fade from blurred to sharp, one by one. Hide-before-load CSS lives in Global Custom Code > Basics */
(function () {
  var config = {
    lines: { duration: 0.8, stagger: 0.08 },
    words: { duration: 0.6, stagger: 0.06 },
    chars: { duration: 0.4, stagger: 0.01 },
    blur: { duration: 1.1, stagger: 0.08 },
    intro: { duration: 1.2, stagger: 0.1, delay: 0.2 },  // lines that are in view on load
    footer: '60%'  // headings in the footer start when the footer's top reaches this point of the screen
  };
  var selector = '[data-split="heading" i], [data-split-reveal]:not([data-split-reveal=""]):not([data-split-reveal="none" i])';

  function show(el) {
    el.style.visibility = 'visible';
    el.style.opacity = '1';
  }

  function typeOf(el) {
    var type = (el.getAttribute('data-split-reveal') || 'lines').trim().toLowerCase();
    return config[type] && type !== 'intro' ? type : 'lines';
  }

  function init() {
    var headings = document.querySelectorAll(selector);
    if (!headings.length) return;

    var ready = window.gsap && window.ScrollTrigger && window.SplitText;
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // No libraries or reduced motion: never leave headings hidden
    if (!ready || reduce) {
      headings.forEach(show);
      return;
    }

    gsap.registerPlugin(SplitText, ScrollTrigger);

    headings.forEach(function (heading) {
      if (heading.dataset.splitInit) return;
      heading.dataset.splitInit = 'true';

      gsap.set(heading, { autoAlpha: 1 });

      var type = typeOf(heading);
      var blur = type === 'blur';
      var types =
        blur ? ['words'] :
        type === 'lines' ? ['lines'] :
        type === 'words' ? ['lines', 'words'] :
        ['lines', 'words', 'chars'];

      var options = {
        type: types.join(', '),
        autoSplit: true,
        linesClass: 'line',
        wordsClass: 'word',
        charsClass: 'letter',
        onSplit: function (instance) {
          var inView = heading.getBoundingClientRect().top < window.innerHeight * 0.8;
          var targets = blur ? instance.words : instance[type];
          // Safari cuts a blurred word off at its own box (tight line height: the bottom of g, p, y). Give the box room, the negative margin keeps the layout the same
          if (blur) gsap.set(targets, { padding: '0.3em 0.1em', margin: '-0.3em -0.1em' });
          var vars = blur
            ? { opacity: 0, x: '-0.5em', filter: 'blur(12px)', ease: 'power3.out', clearProps: 'filter,opacity,transform' }
            : { yPercent: 110, ease: 'expo.out' };
          vars.duration = config[type].duration;
          vars.stagger = config[type].stagger;
          vars.delay = inView ? 0.1 : 0;
          // Lines in view on load (the hero H1): the slower intro timing of the old site
          if (inView && type === 'lines') {
            vars.duration = config.intro.duration;
            vars.stagger = config.intro.stagger;
            vars.delay = config.intro.delay;
          }
          if (!inView) {
            // Inside the footer parallax the heading is still shifted when ScrollTrigger measures it, so time it on the footer itself
            var footer = heading.closest('[data-footer-parallax="wrap" i]');
            vars.scrollTrigger = {
              trigger: footer || heading,
              start: footer ? 'clamp(top ' + config.footer + ')' : 'clamp(top 80%)',
              once: true
            };
          }
          return gsap.from(targets, vars);
        }
      };
      if (!blur) options.mask = 'lines';

      SplitText.create(heading, options);
    });
  }

  function start() {
    var fonts = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    fonts.then(init);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
