/* HERO INTRO (home hero, runs once on load), same feel as the old patrickhuijs.com: the H1 reveals line by line out of a mask (TEXT SPLIT, Heading Animation prop "lines"), then the rest of the hero fades up one after the other: eyebrow, button, then the logo grid tile by tile in reading order (each tile fades in and rises a little, its logo and text move with it). Hooks: [data-hero-intro="text"] and [data-hero-intro="fade"] (fade up in DOM order; text inside the grid moves with its tile), [data-hero-intro="grid"] (its children are the tiles, also through a display: contents slot wrapper; waits for window.phLogoColor so the logos are already recoloured). Hide-before-load CSS lives in the hidden embed at the top of the home hero section. Without GSAP or with reduced motion everything shows at once */
(function () {
  var config = {
    start: 0.65,                                       // after the first H1 line is up (old site: 0.65s)
    item: { duration: 0.9, stagger: 0.08, y: '1.25rem', ease: 'power3.out' }
  };

  function slice(list) {
    return Array.prototype.slice.call(list);
  }

  function init() {
    var grid = document.querySelector('[data-hero-intro="grid" i]');
    var texts = slice(document.querySelectorAll('[data-hero-intro="text" i]'));
    var fades = slice(document.querySelectorAll('[data-hero-intro="fade" i]'));
    if (!grid && !texts.length && !fades.length) return;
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

    // Text inside the grid moves with its tile; the other hooks fade up in DOM order, then the tiles
    var gridTexts = texts.filter(function (el) { return grid && grid.contains(el); });
    var items = texts.concat(fades).filter(function (el) { return gridTexts.indexOf(el) === -1; });
    items.sort(function (a, b) {
      return a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
    });
    items = items.concat(tiles);

    function showAll() {
      items.concat(gridTexts).forEach(function (el) {
        el.style.visibility = 'visible';
      });
    }

    // No GSAP or reduced motion: never leave the hero hidden
    if (!window.gsap || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      showAll();
      return;
    }

    gsap.set(gridTexts, { visibility: 'visible' });
    // Visibility is set explicitly (not autoAlpha's "inherit"): the hide-before-load CSS also hides the tiles' slot wrapper
    gsap.fromTo(items,
      { opacity: 0, y: config.item.y, visibility: 'visible' },
      {
        opacity: 1,
        y: 0,
        duration: config.item.duration,
        ease: config.item.ease,
        stagger: config.item.stagger,
        delay: config.start,
        clearProps: 'transform,opacity'
      }
    );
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
