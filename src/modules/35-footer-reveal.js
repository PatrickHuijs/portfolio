/* FOOTER REVEAL: after the footer heading blurs in (02-text-split), the rest of the footer CTA comes in: the paragraph fades up, then the intro call block (avatar scales up, then its link and text fade up). The bottom row (links, copyright) fades up one by one when the end of the footer comes into view. Timed on the footer itself, not on the elements, because the footer parallax (34-footer-parallax) shifts them while ScrollTrigger measures. Hooks inside [data-footer-parallax="wrap"]: [data-footer-reveal="content"] (children animate in order; a child with [data-split-reveal] is the heading and is skipped), [data-footer-reveal="bar"] (its links, or children without links, animate in order). Without GSAP or with reduced motion everything shows as is */
(function () {
  var config = {
    start: 'clamp(top 60%)',          // same moment as the footer heading (config.footer in 02-text-split)
    barStart: 'clamp(bottom bottom+=60)', // bottom row: when the end of the footer is almost in view
    fade: { y: 20, duration: 1.1, ease: 'power2.out' },
    after: 0.35,                       // seconds after the heading starts before the first element
    gap: 0.25,                         // seconds between the elements of the CTA
    image: { scale: 0.6, duration: 1, ease: 'power3.out' },
    items: { y: 12, duration: 0.8, stagger: 0.12, offset: 0.25, ease: 'power2.out' },
    bar: { y: 12, duration: 0.8, stagger: 0.08, ease: 'power2.out' }
  };

  function visible(el) {
    return el.offsetParent !== null;
  }

  function addAvatar(tl, el, at) {
    var img = el.querySelector('img');
    var text = img ? img.nextElementSibling : null;
    var items = text ? Array.prototype.filter.call(text.children, function (child) {
      return visible(child) && child.textContent.trim() !== '';
    }) : [];
    gsap.set(img, { scale: config.image.scale, opacity: 0, transformOrigin: '50% 50%' });
    tl.to(img, { scale: 1, opacity: 1, duration: config.image.duration, ease: config.image.ease, clearProps: 'transform,opacity' }, at);
    if (items.length) {
      gsap.set(items, { opacity: 0, y: config.items.y });
      tl.to(items, {
        opacity: 1, y: 0, duration: config.items.duration, ease: config.items.ease,
        stagger: config.items.stagger, clearProps: 'transform,opacity'
      }, at + config.items.offset);
    }
  }

  function addFade(tl, el, at) {
    gsap.set(el, { opacity: 0, y: config.fade.y });
    tl.to(el, { opacity: 1, y: 0, duration: config.fade.duration, ease: config.fade.ease, clearProps: 'transform,opacity' }, at);
  }

  function barItems(bar) {
    var out = [];
    Array.prototype.forEach.call(bar.children, function (child) {
      var links = child.querySelectorAll('a');
      if (links.length > 1) out = out.concat(Array.prototype.slice.call(links));
      else out.push(child);
    });
    return out.filter(visible);
  }

  function init() {
    if (!window.gsap || !window.ScrollTrigger) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    gsap.registerPlugin(ScrollTrigger);

    document.querySelectorAll('[data-footer-parallax="wrap" i]').forEach(function (wrap) {
      if (wrap.dataset.footerRevealReady) return;
      wrap.dataset.footerRevealReady = 'true';

      var content = wrap.querySelector('[data-footer-reveal="content" i]');
      if (content) {
        var tl = gsap.timeline({ scrollTrigger: { trigger: wrap, start: config.start, once: true } });
        var at = config.after;
        Array.prototype.forEach.call(content.children, function (child) {
          if (!visible(child) || child.matches('[data-split-reveal]') || child.querySelector('[data-split-reveal]')) return;
          if (child.querySelector('img')) addAvatar(tl, child, at);
          else addFade(tl, child, at);
          at += config.gap;
        });
      }

      var bar = wrap.querySelector('[data-footer-reveal="bar" i]');
      if (bar) {
        var items = barItems(bar);
        if (items.length) {
          gsap.set(items, { opacity: 0, y: config.bar.y });
          gsap.to(items, {
            opacity: 1, y: 0, duration: config.bar.duration, ease: config.bar.ease,
            stagger: config.bar.stagger, clearProps: 'transform,opacity',
            scrollTrigger: { trigger: wrap, start: config.barStart, once: true }
          });
        }
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
