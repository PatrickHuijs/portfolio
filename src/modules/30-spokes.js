/* SPOKES: line diagram in the homepage credentials section. Points sit still and move a little with the mouse: the center follows the cursor, nearby points are pulled towards it, the lines stay attached, and everything glides back when the mouse leaves. Mouse only: static on touch and with reduced motion. Positions come from the Webflow classes (left/top in %). Hooks, all inside one wrapper: [data-spokes="wrap"], [data-spokes="center"], [data-spokes="node"] (each point with its label), [data-spokes="line"] (SVG line per point, same order as the nodes) */
(function () {
  var config = {
    center: 0.13,   // how far the center follows the mouse (share of the distance to the middle)
    pull: 0.32,     // how strongly a nearby point is pulled towards the mouse
    reach: 0.28,    // pull radius, as a share of the wrapper width
    depth: [0.05, 0.03, 0.06, 0.035, 0.03, 0.055, 0.04], // small drift per point, so they don't move as one block
    ease: 'power3.out',
    back: 0.5       // extra seconds to glide back
  };

  function slice(list) {
    return Array.prototype.slice.call(list);
  }

  function init() {
    if (!window.gsap) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    document.querySelectorAll('[data-spokes="wrap" i]').forEach(function (wrap) {
      if (wrap.dataset.spokesReady) return;
      var center = wrap.querySelector('[data-spokes="center" i]');
      var nodes = slice(wrap.querySelectorAll('[data-spokes="node" i]'));
      var lines = slice(wrap.querySelectorAll('[data-spokes="line" i]'));
      if (!center || !nodes.length) return;
      wrap.dataset.spokesReady = 'true';

      var width = 0;
      var height = 0;
      var points = [center].concat(nodes).map(function (el, i) {
        return {
          el: el, x: 0, y: 0, restX: 0, restY: 0,
          depth: i === 0 ? config.center : config.depth[(i - 1) % config.depth.length],
          pull: i === 0 ? 0 : config.pull,
          duration: i === 0 ? 0.9 : 0.8 + ((i * 3) % 5) * 0.12
        };
      });

      function draw() {
        var c = points[0];
        points.forEach(function (p, i) {
          p.el.style.transform = 'translate3d(' + p.x + 'px, ' + p.y + 'px, 0)';
          var line = i > 0 ? lines[i - 1] : null;
          if (!line) return;
          line.setAttribute('x1', c.restX + c.x);
          line.setAttribute('y1', c.restY + c.y);
          line.setAttribute('x2', p.restX + p.x);
          line.setAttribute('y2', p.restY + p.y);
        });
      }

      function measure() {
        width = wrap.clientWidth;
        height = wrap.clientHeight;
        points.forEach(function (p) {
          var style = window.getComputedStyle(p.el);
          p.restX = parseFloat(style.left) || 0;
          p.restY = parseFloat(style.top) || 0;
        });
        draw();
      }

      function move(p, x, y, duration) {
        gsap.to(p, { x: x, y: y, duration: duration, ease: config.ease, overwrite: true, onUpdate: draw });
      }

      wrap.addEventListener('pointermove', function (event) {
        var box = wrap.getBoundingClientRect();
        var mouseX = event.clientX - box.left;
        var mouseY = event.clientY - box.top;
        var reach = width * config.reach;
        points.forEach(function (p) {
          var dx = mouseX - p.restX;
          var dy = mouseY - p.restY;
          var near = p.pull * Math.exp(-(dx * dx + dy * dy) / (reach * reach));
          move(p,
            (mouseX - width / 2) * p.depth + dx * near,
            (mouseY - height / 2) * p.depth + dy * near,
            p.duration
          );
        });
      });

      wrap.addEventListener('pointerleave', function () {
        points.forEach(function (p) {
          move(p, 0, 0, p.duration + config.back);
        });
      });

      if (window.ResizeObserver) new ResizeObserver(measure).observe(wrap);
      else window.addEventListener('resize', measure);
      measure();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
