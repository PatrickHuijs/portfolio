/* TESTIMONIAL SLIDER: the testimonial card on the Book a call page switches between its slides on its own. The card and its background stay, only the content crossfades (CSS on .book_slide, the .is-active combo shows one slide). A ring in the bottom right corner fills while a slide is up, then the next one shows; hovering the card pauses the ring and the autoplay, leaving continues. Hooks: [data-testimonials="progress"] (the ring's progress circle, inside the card); slides are the .book_slide elements in the same card. Without the script the first slide stays visible */
(function () {
  var config = {
    duration: 6,  // seconds each testimonial stays
    active: 'is-active'
  };

  function slice(list) {
    return Array.prototype.slice.call(list);
  }

  function init() {
    if (!window.gsap) return;

    document.querySelectorAll('[data-testimonials="progress" i]').forEach(function (ring) {
      if (ring.dataset.testimonialsInit) return;
      ring.dataset.testimonialsInit = 'true';

      var card = ring.closest('.book_testimonial');
      var slides = card ? slice(card.querySelectorAll('.book_slide')) : [];
      if (!card || slides.length < 2) return;

      var index = Math.max(0, slides.findIndex(function (slide) { return slide.classList.contains(config.active); }));

      function show(next) {
        index = next;
        slides.forEach(function (slide, i) {
          var on = i === index;
          slide.classList.toggle(config.active, on);
          slide.setAttribute('aria-hidden', on ? 'false' : 'true');
        });
      }
      show(index);

      var tween = gsap.fromTo(ring, { attr: { 'stroke-dashoffset': 100 } }, {
        attr: { 'stroke-dashoffset': 0 },
        duration: config.duration,
        ease: 'none',
        repeat: -1,
        repeatDelay: 0,
        onRepeat: function () {
          show((index + 1) % slides.length);
        }
      });

      // Pause while the pointer is over the card or focus is inside it
      function pause() { tween.pause(); }
      function play() { tween.play(); }
      card.addEventListener('pointerenter', function (event) {
        if (event.pointerType === 'mouse' || event.pointerType === 'pen') pause();
      });
      card.addEventListener('pointerleave', function (event) {
        if (event.pointerType === 'mouse' || event.pointerType === 'pen') play();
      });
      card.addEventListener('focusin', pause);
      card.addEventListener('focusout', play);
    });
  }

  window.Webflow = window.Webflow || [];
  window.Webflow.push(init);
})();
