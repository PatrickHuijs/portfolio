/* HERO INTRO (home hero, runs once on load): the eyebrow slides up out of a mask; the logo grid builds as a diagonal wave from the top left (each tile scales up slightly and fades in), each logo lands a beat after its tile going from blurred to sharp (same motion as the H1 blur reveal), and the text in the grid slides up out of a mask with its tile. The H1 runs its own blur reveal (TEXT SPLIT). Hooks: [data-hero-intro="text"] (lines slide up), [data-hero-intro="grid"] (its children are the tiles, also through a display: contents slot wrapper; the logo in each tile is its [data-logo-color] SVG or img; waits for window.phLogoColor). Hide-before-load CSS lives in the hidden embed at the top of the home hero section. Without GSAP or with reduced motion everything shows at once */
(function () {
  var config = {
    delay: 0.1,                                                   // matches the H1 blur reveal start
    text: { duration: 0.9, stagger: 0.08 },                       // eyebrow and grid text, lines sliding up
    tiles: { start: 0.5, duration: 1, amount: 0.4, scale: 0.97, y: '0rem' },
    logos: { offset: 0.15, duration: 0.8, blur: 'blur(4px)', scale: 1 },
    gridText: { offset: 0.25 }                                    // text in a tile starts this long after the tiles
  };

  function slice(list) {
    return Array.prototype.slice.call(list);
  }

  function init() {
    var grid = document.querySelector('[data-hero-intro="grid" i]');
    var texts = slice(document.querySelectorAll('[data-hero-intro="text" i]'));
    if (!grid && !texts.length) return;
    if (document.documentElement.dataset.heroIntroInit) return;
    document.documentElement.dataset.heroIntroInit = 'true';

    // Tiles are the grid's children; a slot wrapper with display: contents (Logo grid component) is looked through
    var tiles = [];
    if (grid) {
      slice(grid.children).forEach(function (child) {
        if (getComputedStyle(child).display === 'contents') {
          tiles = tiles.concat(slice(child.children));
        } else {
          tiles.push(child);
        }
      });
    }
    var logos = [];
    tiles.forEach(function (tile) {
      var img = tile.querySelector('[data-logo-color], img');
      if (img) logos.push(img);
    });

    function showAll() {
      texts.concat(tiles).forEach(function (el) {
        el.style.visibility = 'visible';
      });
    }

    // No GSAP or reduced motion: never leave the hero hidden
    if (!window.gsap || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      showAll();
      return;
    }

    var tl = gsap.timeline({ delay: config.delay, defaults: { ease: 'expo.out' } });
    var tilesAt = config.tiles.start;

    // Eyebrow and grid text: lines slide up out of a mask; the split is undone afterwards
    texts.forEach(function (el) {
      var inGrid = grid && grid.contains(el);
      var at = inGrid ? tilesAt + config.gridText.offset : 0;
      tl.set(el, { visibility: 'visible' }, at);

      if (window.SplitText) {
        gsap.registerPlugin(SplitText);
        var split = SplitText.create(el, { type: 'lines', mask: 'lines', linesClass: 'line' });
        tl.from(split.lines, {
          yPercent: 110,
          duration: config.text.duration,
          stagger: config.text.stagger,
          onComplete: function () {
            split.revert();
          }
        }, at);
      } else {
        tl.from(el, { yPercent: 40, opacity: 0, duration: config.text.duration, clearProps: 'transform,opacity' }, at);
      }
    });

    // Tiles: a diagonal wave from the top left
    if (tiles.length) {
      tl.set(tiles, { visibility: 'visible' }, tilesAt);
      tl.from(tiles, {
        opacity: 0,
        scale: config.tiles.scale,
        y: config.tiles.y,
        duration: config.tiles.duration,
        stagger: { grid: 'auto', from: 'start', amount: config.tiles.amount },
        clearProps: 'transform,opacity'
      }, tilesAt);
    }

    // Logos: each one lands a beat after its tile, blurred to sharp
    if (logos.length) {
      tl.from(logos, {
        opacity: 0,
        scale: config.logos.scale,
        filter: config.logos.blur,
        duration: config.logos.duration,
        ease: 'power3.out',
        stagger: { grid: 'auto', from: 'start', amount: config.tiles.amount },
        clearProps: 'transform,opacity,filter'
      }, tilesAt + config.logos.offset);
    }
  }

  function start() {
    var fonts = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    // Wait for the logos to be recoloured (LOGO COLOR) so the intro animates the final inline SVGs
    Promise.all([fonts, window.phLogoColor || Promise.resolve()]).then(init);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
