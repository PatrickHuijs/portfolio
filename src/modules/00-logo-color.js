/* LOGO COLOR: client logos are uploaded once, in black. This swaps each marked SVG image for the same SVG inline, with every fill and stroke set to currentColor, so the logo takes the text colour of its class (set natively in Webflow, hover and dark sections included). Mask and clip-path contents are left alone. The img's classes, alt text and size carry over. Runs first; window.phLogoColor resolves when all logos are swapped (the hero intro waits for it, max 1.5s). Hooks: img[data-logo-color] (put it on the logo image in each component or element). Without fetch or on an error the black image simply stays */
(function () {
  var config = {
    timeout: 1500 // ms: never hold up anything waiting on logos longer than this
  };

  var cache = {};
  var resolveReady;
  window.phLogoColor = new Promise(function (resolve) {
    resolveReady = resolve;
    setTimeout(resolve, config.timeout);
  });

  function load(url) {
    if (!cache[url]) {
      cache[url] = fetch(url, { mode: 'cors' }).then(function (response) {
        if (!response.ok) throw new Error(response.status);
        return response.text();
      });
    }
    return cache[url];
  }

  function recolor(svg) {
    svg.querySelectorAll('*').forEach(function (node) {
      if (node.closest('mask, clipPath')) return;
      ['fill', 'stroke'].forEach(function (attr) {
        var value = node.getAttribute(attr);
        if (value && value !== 'none' && value.indexOf('url(') !== 0) node.setAttribute(attr, 'currentColor');
        if (node.style && node.style[attr] && node.style[attr] !== 'none') node.style[attr] = 'currentColor';
      });
    });
    ['fill', 'stroke'].forEach(function (attr) {
      var value = svg.getAttribute(attr);
      if (value && value !== 'none') svg.setAttribute(attr, 'currentColor');
    });
  }

  function swap(img) {
    var url = img.currentSrc || img.src;
    if (!url || !/\.svg(\?|#|$)/i.test(url)) return Promise.resolve();
    return load(url).then(function (text) {
      var doc = new DOMParser().parseFromString(text, 'image/svg+xml');
      var svg = doc.documentElement;
      if (!svg || svg.nodeName.toLowerCase() !== 'svg') return;
      svg = document.importNode(svg, true);
      recolor(svg);
      // Size comes from the img's class, not the file
      svg.removeAttribute('width');
      svg.removeAttribute('height');
      if (img.className) svg.setAttribute('class', img.className);
      var alt = img.getAttribute('alt');
      if (alt) {
        svg.setAttribute('role', 'img');
        svg.setAttribute('aria-label', alt);
      } else {
        svg.setAttribute('aria-hidden', 'true');
      }
      svg.setAttribute('focusable', 'false');
      svg.setAttribute('data-logo-color', 'done');
      // Keep ids in the file unique when the same logo is used twice (masks, clip paths)
      var suffix = '-' + Math.random().toString(36).slice(2, 7);
      var ids = [];
      svg.querySelectorAll('[id]').forEach(function (node) {
        ids.push(node.id);
        node.id = node.id + suffix;
      });
      if (ids.length) {
        svg.querySelectorAll('*').forEach(function (node) {
          ['mask', 'clip-path', 'fill', 'stroke', 'filter', 'href', 'xlink:href'].forEach(function (attr) {
            var value = node.getAttribute(attr);
            if (!value || value.indexOf('#') === -1) return;
            ids.forEach(function (id) {
              value = value.split('url(#' + id + ')').join('url(#' + id + suffix + ')');
              if (value === '#' + id) value = '#' + id + suffix;
            });
            node.setAttribute(attr, value);
          });
        });
      }
      img.replaceWith(svg);
    }).catch(function () {});
  }

  function init() {
    var images = Array.prototype.slice.call(document.querySelectorAll('img[data-logo-color]'));
    Promise.all(images.map(swap)).then(function () { resolveReady(); });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
