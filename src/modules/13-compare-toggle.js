/* COMPARE TOGGLE (based on Osmo Supply: Toggle Switch): segmented toggle where each button keeps its own width; the pill slides to the selected button and grows or shrinks to its width. It switches one chart between options: the bars grow and shrink, and the label at the end of each bar and the legend text move up and out while the new text comes up from below. Hooks: [data-toggle-init] (toggle wrapper, position relative), [data-toggle-bg] (the pill, absolute at the left edge; the script sets its position and width), [data-toggle-btn] (each button; [data-toggle-active] = selected on load, [data-toggle-legend] = legend text for that option). In the same section: [data-toggle-legend-target] (legend text that changes), [data-compare-bar] with [data-compare-width-2], [data-compare-width-3] (bar width per option, e.g. 45%), [data-compare-text] with [data-compare-text-2], [data-compare-text-3] (label per option). Option 1 values are the bar width and label on the page itself; an empty value keeps option 1 */
(function () {
  var config = {
    pillDuration: 0.5,
    pillEase: 'power4.inOut',
    barDuration: 0.8,
    barEase: 'expo.out',
    labelOut: 0.25,   // seconds the old text takes to move up and out (bar labels and legend)
    labelIn: 0.45,    // seconds the new text takes to come up from below
    labelShift: 100   // how far the texts travel, in % of their own height
  };

  function slice(list) {
    return Array.prototype.slice.call(list);
  }

  function optionValues(el, first, attr, count) {
    var values = [first];
    for (var i = 2; i <= count; i++) {
      var value = (el.getAttribute(attr + '-' + i) || '').trim();
      values.push(value || first);
    }
    return values;
  }

  function init() {
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var animate = !!window.gsap && !reduce;

    document.querySelectorAll('[data-toggle-init]').forEach(function (toggle) {
      if (toggle.dataset.toggleReady) return;
      var buttons = slice(toggle.querySelectorAll('[data-toggle-btn]'));
      if (buttons.length < 2) return;
      toggle.dataset.toggleReady = 'true';

      var count = buttons.length;
      var pill = toggle.querySelector('[data-toggle-bg]');
      var scope = toggle.closest('section') || document;
      var legend = scope.querySelector('[data-toggle-legend-target]');

      var bars = slice(scope.querySelectorAll('[data-compare-bar]')).map(function (el) {
        return { el: el, values: optionValues(el, el.style.width || '', 'data-compare-width', count) };
      });
      var texts = slice(scope.querySelectorAll('[data-compare-text]')).map(function (el) {
        return { el: el, values: optionValues(el, el.textContent.trim(), 'data-compare-text', count) };
      });
      var legendValues = buttons.map(function (btn, i) {
        var value = (btn.getAttribute('data-toggle-legend') || '').trim();
        return value || (i === 0 && legend ? legend.textContent.trim() : '');
      });

      var activeIndex = buttons.findIndex(function (btn) {
        return btn.hasAttribute('data-toggle-active');
      });
      if (activeIndex < 0) activeIndex = 0;

      // Pill: slide to the selected button and take its width
      function movePill(withMotion) {
        if (!pill) return;
        var btn = buttons[activeIndex];
        var x = btn.offsetLeft;
        var width = btn.offsetWidth;
        if (withMotion) {
          gsap.to(pill, { x: x, width: width, duration: config.pillDuration, ease: config.pillEase, overwrite: true });
        } else if (window.gsap) {
          gsap.set(pill, { x: x, width: width });
        } else {
          pill.style.transform = 'translateX(' + x + 'px)';
          pill.style.width = width + 'px';
        }
      }

      // Bar label or legend: the old text moves up and out, the new text comes up from below
      function rollText(el, value, withMotion) {
        if (!el || !value || el.textContent.trim() === value) return;
        if (!withMotion) {
          el.textContent = value;
          return;
        }
        gsap.killTweensOf(el);
        gsap.to(el, {
          yPercent: -config.labelShift,
          opacity: 0,
          duration: config.labelOut,
          ease: 'power2.in',
          onComplete: function () {
            el.textContent = value;
            gsap.fromTo(el,
              { yPercent: config.labelShift, opacity: 0 },
              { yPercent: 0, opacity: 1, duration: config.labelIn, ease: 'power3.out' }
            );
          }
        });
      }

      function setActive(index, withMotion) {
        activeIndex = index;
        movePill(withMotion);

        buttons.forEach(function (btn, i) {
          var on = i === index;
          btn.setAttribute('aria-pressed', on ? 'true' : 'false');
          btn.toggleAttribute('data-toggle-active', on);
          btn.tabIndex = on ? 0 : -1;
        });

        bars.forEach(function (bar) {
          var width = bar.values[index];
          if (!width) return;
          if (withMotion) {
            gsap.to(bar.el, { width: width, duration: config.barDuration, ease: config.barEase, overwrite: true });
          } else {
            bar.el.style.width = width;
          }
        });

        texts.forEach(function (text) {
          rollText(text.el, text.values[index], withMotion);
        });
        rollText(legend, legendValues[index], withMotion);
      }

      buttons.forEach(function (btn) {
        btn.addEventListener('click', function () {
          var index = buttons.indexOf(btn);
          if (index !== activeIndex) setActive(index, animate);
        });
        btn.addEventListener('keydown', function (event) {
          var dir = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
          if (!dir) return;
          event.preventDefault();
          var next = (activeIndex + dir + count) % count;
          setActive(next, animate);
          buttons[next].focus();
        });
      });

      setActive(activeIndex, false);

      // Button widths change with fonts loading and the screen size, so the pill follows
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(function () {
          movePill(false);
        });
      }
      window.addEventListener('resize', function () {
        movePill(false);
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
