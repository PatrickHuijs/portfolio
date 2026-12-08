/* AVATAR REVEAL ON SCROLL: the avatar image scales up into place, then the elements next to it (link, name, role) fade up one by one. Used for the intro call block in the CTA (Author component). Hooks: [data-avatar-reveal] on a wrapper around the component; the img inside is the avatar, the visible children of the element after it are the items. Without GSAP or with reduced motion everything shows as is */
(function () {
  var config = {
    start: 'top 85%',
    image: { scale: 0.6, duration: 1, ease: 'power3.out' },
    items: { y: 12, duration: 0.8, stagger: 0.12, offset: 0.25, ease: 'power2.out' }
  };

  function init() {
    if (!window.gsap || !window.ScrollTrigger) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    gsap.registerPlugin(ScrollTrigger);

    gsap.utils.toArray('[data-avatar-reveal]').forEach(function (wrap) {
      var img = wrap.querySelector('img');
      if (!img) return;
      var text = img.nextElementSibling;
      var items = text ? Array.prototype.filter.call(text.children, function (el) {
        return el.offsetParent !== null && el.textContent.trim() !== '';
      }) : [];

      gsap.set(img, { scale: config.image.scale, opacity: 0, transformOrigin: '50% 50%' });
      if (items.length) gsap.set(items, { opacity: 0, y: config.items.y });

      var tl = gsap.timeline({
        scrollTrigger: { trigger: wrap, start: config.start, toggleActions: 'play none none none' }
      });
      tl.to(img, {
        scale: 1,
        opacity: 1,
        duration: config.image.duration,
        ease: config.image.ease,
        clearProps: 'transform,opacity'
      });
      if (items.length) {
        tl.to(items, {
          opacity: 1,
          y: 0,
          duration: config.items.duration,
          ease: config.items.ease,
          stagger: config.items.stagger,
          clearProps: 'transform,opacity'
        }, config.items.offset);
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
