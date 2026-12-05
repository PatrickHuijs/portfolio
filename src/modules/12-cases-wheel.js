/* CASES WHEEL: sticky client cases that turn like a wheel while scrolling (desktop only). Hooks: [data-case-scroll="sticky"] = the sticky container holding native Webflow Tabs (found by Webflow's .w-tabs / .w-tab-link / .w-tab-pane classes); its parent is the tall scroll track (its height class sets the scroll length). The script sets [data-case-scroll-mode="on"], which stacks the panes and gives them 4rem room to drift above and below (CSS in Global Custom Code > Basics). Each case holds in the middle and drifts slowly with the scroll, then shoots out while the next one comes in, both directions. Clicking a logo scrolls to its case. Below 992px the native tabs stay */
(function () {
  var config = {
    media: '(min-width: 992px)',
    hold: 0.38,       // share of each step (0 to 0.5) where a case stays in the middle; higher = longer hold, faster swap
    drag: 4,          // how far a case drifts while it holds, in % of its height
    exitScale: 0.94,  // scale of a case while it shoots out or comes in; every case is full size in the middle
    smooth: 0.6,      // seconds the cases trail the scroll; higher = heavier
    clickDuration: 1.2
  };

  function slice(list) {
    return Array.prototype.slice.call(list);
  }

  function init() {
    if (!window.gsap || !window.ScrollTrigger) return;
    gsap.registerPlugin(ScrollTrigger);

    document.querySelectorAll('[data-case-scroll="sticky" i]').forEach(function (sticky) {
      if (sticky.dataset.caseScrollInit) return;
      sticky.dataset.caseScrollInit = 'true';

      var track = sticky.parentElement;
      var tabs = sticky.querySelector('.w-tabs');
      var links = slice(sticky.querySelectorAll('.w-tab-link'));
      var panes = slice(sticky.querySelectorAll('.w-tab-pane'));
      if (!track || !tabs || links.length < 2 || links.length !== panes.length) return;

      var last = panes.length - 1;
      var swapEase = gsap.parseEase('power2.inOut');
      var mm = gsap.matchMedia();

      mm.add({
        desktop: config.media,
        reduce: '(prefers-reduced-motion: reduce)'
      }, function (context) {
        if (!context.conditions.desktop) return;
        var reduce = context.conditions.reduce;
        var current = -1;

        sticky.setAttribute('data-case-scroll-mode', 'on');

        // quickTo needs single properties, so scale runs as scaleX + scaleY
        var setters = panes.map(function (pane) {
          var vars = { duration: reduce ? 0 : config.smooth, ease: 'power3.out' };
          return {
            y: gsap.quickTo(pane, 'yPercent', vars),
            scaleX: gsap.quickTo(pane, 'scaleX', vars),
            scaleY: gsap.quickTo(pane, 'scaleY', vars),
            opacity: gsap.quickTo(pane, 'opacity', vars)
          };
        });

        // Position of a case at distance d (in steps) from the middle: 0 = centred, negative = above, positive = below
        function stateAt(d) {
          var size = Math.abs(d);
          var dir = d < 0 ? -1 : 1;
          if (reduce) return { y: 0, scale: 1, opacity: size < 0.5 ? 1 : 0 };
          if (size <= config.hold) {
            return { y: dir * (size / config.hold) * config.drag, scale: 1, opacity: 1 };
          }
          var p = Math.min(1, (size - config.hold) / (1 - 2 * config.hold));
          var e = swapEase(p);
          return {
            y: dir * (config.drag + (100 - config.drag) * e),
            scale: 1 - (1 - config.exitScale) * e,
            opacity: p < 1 ? 1 - 0.5 * p : 0
          };
        }

        // Logo highlight and pane state follow the case in the middle
        function setCurrent(index) {
          if (index === current) return;
          current = index;
          links.forEach(function (link, i) {
            var on = i === index;
            link.classList.toggle('w--current', on);
            link.setAttribute('aria-selected', on ? 'true' : 'false');
            link.setAttribute('tabindex', on ? '0' : '-1');
            panes[i].classList.toggle('w--tab-active', on);
            panes[i].setAttribute('aria-hidden', on ? 'false' : 'true');
            panes[i].style.pointerEvents = on ? '' : 'none';
          });
        }

        function render(progress, instant) {
          var position = progress * last;
          panes.forEach(function (pane, i) {
            var state = stateAt(i - position);
            if (instant) {
              gsap.set(pane, { yPercent: state.y, scaleX: state.scale, scaleY: state.scale, opacity: state.opacity });
            } else {
              setters[i].y(state.y);
              setters[i].scaleX(state.scale);
              setters[i].scaleY(state.scale);
              setters[i].opacity(state.opacity);
            }
          });
          setCurrent(Math.round(position));
        }

        var trigger = ScrollTrigger.create({
          trigger: track,
          start: 'top top',
          end: 'bottom bottom',
          onUpdate: function (self) {
            render(self.progress, false);
          },
          onRefresh: function (self) {
            render(self.progress, true);
          }
        });

        render(trigger.progress, true);

        function goTo(index) {
          var top = trigger.start + (trigger.end - trigger.start) * index / last;
          if (window.lenis && typeof window.lenis.scrollTo === 'function') {
            window.lenis.scrollTo(top, { duration: config.clickDuration });
          } else {
            window.scrollTo({ top: top, behavior: reduce ? 'auto' : 'smooth' });
          }
        }

        // Clicks and arrow keys on the logos scroll to that case instead of switching the native tab
        function onClick(event) {
          var link = event.target.closest ? event.target.closest('.w-tab-link') : null;
          if (!link || links.indexOf(link) === -1) return;
          event.preventDefault();
          event.stopPropagation();
          goTo(links.indexOf(link));
        }

        function onKey(event) {
          var link = event.target.closest ? event.target.closest('.w-tab-link') : null;
          var index = link ? links.indexOf(link) : -1;
          if (index === -1) return;
          var next;
          if (event.key === 'ArrowDown' || event.key === 'ArrowRight') next = Math.min(last, index + 1);
          else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') next = Math.max(0, index - 1);
          else if (event.key === 'Home') next = 0;
          else if (event.key === 'End') next = last;
          else return;
          event.preventDefault();
          event.stopPropagation();
          links[next].focus();
          goTo(next);
        }

        tabs.addEventListener('click', onClick, true);
        tabs.addEventListener('keydown', onKey, true);

        return function () {
          tabs.removeEventListener('click', onClick, true);
          tabs.removeEventListener('keydown', onKey, true);
          sticky.removeAttribute('data-case-scroll-mode');
          panes.forEach(function (pane) {
            pane.removeAttribute('aria-hidden');
            pane.style.pointerEvents = '';
          });
          gsap.set(panes, { clearProps: 'transform,opacity' });
        };
      });
    });
  }

  // Wait for Webflow's own tabs setup, otherwise it resets the current tab afterwards
  window.Webflow = window.Webflow || [];
  window.Webflow.push(init);
})();
