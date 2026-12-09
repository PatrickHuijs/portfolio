/* CASES MENU (tablet and mobile): the case logos scroll sideways (CSS snaps each logo to the left edge, scrollbar hidden). Tapping a logo, or swiping a case left or right, crossfades to that case instead of Webflow's hide-then-show tab switch while the case area glides to the new height, and slides its logo to the left so it is fully in view. The script sets [data-cases-mode="fade"] on the Tabs element; the CSS for it stacks the panes and fades them (hidden embed in the Client cases section). Without the script the native tabs keep working. Small square arrow buttons below the case step to the previous or next case. Desktop is left to CASES WHEEL. Hooks: [data-cases="menu"] (the Tabs menu), [data-cases="prev"] and [data-cases="next"] (arrow buttons next to the Tabs) */
(function () {
  var config = {
    media: '(max-width: 991px)',
    swipe: 50,   // px a finger must travel sideways to count as a swipe
    ratio: 1.5,  // sideways travel must be this many times the vertical travel, so page scrolling is left alone
    duration: 0.6, // seconds for the height glide; keep equal to the crossfade in the section embed
    ease: 'cubic-bezier(0.65, 0, 0.35, 1)'
  };

  function slice(list) {
    return Array.prototype.slice.call(list);
  }

  function init() {
    var mq = window.matchMedia(config.media);
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

    document.querySelectorAll('[data-cases="menu" i]').forEach(function (menu) {
      if (menu.dataset.casesMenuInit) return;
      menu.dataset.casesMenuInit = 'true';

      var tabs = menu.closest('.w-tabs');
      var content = tabs ? tabs.querySelector('.w-tab-content') : null;
      var links = slice(menu.querySelectorAll('.w-tab-link'));
      var panes = content ? slice(content.querySelectorAll(':scope > .w-tab-pane')) : [];
      if (!tabs || links.length < 2 || links.length !== panes.length) return;

      var scope = tabs.parentElement || document;
      var arrows = [];
      slice(scope.querySelectorAll('[data-cases="prev" i]')).forEach(function (el) { arrows.push({ el: el, dir: -1 }); });
      slice(scope.querySelectorAll('[data-cases="next" i]')).forEach(function (el) { arrows.push({ el: el, dir: 1 }); });

      function currentIndex() {
        return links.findIndex(function (link) { return link.classList.contains('w--current'); });
      }

      function slideLogo(link) {
        var left = menu.scrollLeft + link.getBoundingClientRect().left - menu.getBoundingClientRect().left;
        menu.scrollTo({ left: left, behavior: reduce.matches ? 'auto' : 'smooth' });
      }

      // The case area glides from the old case's height to the new one while they crossfade
      function glide(update) {
        if (!content || reduce.matches) {
          update();
          return;
        }
        var from = content.offsetHeight;
        clearTimeout(content._casesGlide);
        content.style.transition = '';
        content.style.height = '';
        update();
        var to = content.offsetHeight;
        if (from === to) return;
        content.style.height = from + 'px';
        content.offsetHeight; // apply the start height before the transition
        content.style.transition = 'height ' + config.duration + 's ' + config.ease;
        content.style.height = to + 'px';
        content._casesGlide = setTimeout(function () {
          content.style.height = '';
          content.style.transition = '';
        }, config.duration * 1000 + 50);
      }

      function activate(index, focus) {
        if (index === currentIndex()) {
          slideLogo(links[index]);
          return;
        }
        glide(function () {
          setClasses(index);
        });
        if (focus) links[index].focus({ preventScroll: true });
        slideLogo(links[index]);
      }

      function setClasses(index) {
        arrows.forEach(function (arrow) {
          var off = arrow.dir < 0 ? index <= 0 : index >= links.length - 1;
          arrow.el.classList.toggle('is-disabled', off);
          arrow.el.disabled = off;
        });
        links.forEach(function (link, i) {
          var on = i === index;
          link.classList.toggle('w--current', on);
          link.setAttribute('aria-selected', on ? 'true' : 'false');
          link.setAttribute('tabindex', on ? '0' : '-1');
          panes[i].classList.toggle('w--tab-active', on);
          panes[i].setAttribute('aria-hidden', on ? 'false' : 'true');
        });
      }

      // Fade mode on tablet and mobile; Webflow's inline fade styles would fight the crossfade, so they are cleared
      function setMode() {
        if (mq.matches) {
          tabs.setAttribute('data-cases-mode', 'fade');
          panes.forEach(function (pane) {
            pane.style.opacity = '';
            pane.style.transition = '';
          });
        } else {
          tabs.removeAttribute('data-cases-mode');
          panes.forEach(function (pane) { pane.removeAttribute('aria-hidden'); });
        }
      }
      setMode();
      if (mq.addEventListener) mq.addEventListener('change', setMode);

      // Taps and arrow keys on the logos switch the case here instead of in Webflow's tabs script
      tabs.addEventListener('click', function (event) {
        if (!mq.matches) return;
        var link = event.target.closest ? event.target.closest('.w-tab-link') : null;
        var index = link ? links.indexOf(link) : -1;
        if (index === -1) return;
        event.preventDefault();
        event.stopPropagation();
        activate(index, false);
      }, true);

      tabs.addEventListener('keydown', function (event) {
        if (!mq.matches) return;
        var link = event.target.closest ? event.target.closest('.w-tab-link') : null;
        var index = link ? links.indexOf(link) : -1;
        if (index === -1) return;
        var next;
        if (event.key === 'ArrowRight') next = Math.min(links.length - 1, index + 1);
        else if (event.key === 'ArrowLeft') next = Math.max(0, index - 1);
        else if (event.key === 'Home') next = 0;
        else if (event.key === 'End') next = links.length - 1;
        else return;
        event.preventDefault();
        event.stopPropagation();
        activate(next, true);
      }, true);

      arrows.forEach(function (arrow) {
        arrow.el.addEventListener('click', function () {
          var next = currentIndex() + arrow.dir;
          if (next < 0 || next >= links.length) return;
          activate(next, false);
        });
      });
      setClasses(Math.max(0, currentIndex()));

      if (!content) return;
      var startX = 0;
      var startY = 0;
      var tracking = false;

      content.addEventListener('touchstart', function (event) {
        if (!mq.matches || event.touches.length !== 1) return;
        tracking = true;
        startX = event.touches[0].clientX;
        startY = event.touches[0].clientY;
      }, { passive: true });

      content.addEventListener('touchend', function (event) {
        if (!tracking) return;
        tracking = false;
        var touch = event.changedTouches[0];
        var dx = touch.clientX - startX;
        var dy = touch.clientY - startY;
        if (Math.abs(dx) < config.swipe || Math.abs(dx) < Math.abs(dy) * config.ratio) return;
        var current = currentIndex();
        var next = current + (dx < 0 ? 1 : -1);
        if (current === -1 || next < 0 || next >= links.length) return;
        activate(next, false);
      }, { passive: true });

      content.addEventListener('touchcancel', function () {
        tracking = false;
      }, { passive: true });
    });
  }

  // Run after Webflow's own tabs setup
  window.Webflow = window.Webflow || [];
  window.Webflow.push(init);
})();
