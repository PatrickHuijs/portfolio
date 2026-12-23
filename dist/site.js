/*! Patrick Huijs 2027 site scripts v1.31.0. Source: github.com/PatrickHuijs/portfolio (src/modules). Built 2026-12-23 */
// 00-logo-color.js
try {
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
} catch (error) {
  console.error('[ph-site] 00-logo-color.js', error);
}

// 01-site.js
try {
/* SITE: Lenis smooth scroll synced with GSAP ScrollTrigger. Exposes window.lenis. Libraries load in Site settings > Head. Skipped with prefers-reduced-motion */
(function () {
  function init() {
    if (window.__phSiteInit) return;
    window.__phSiteInit = true;

    var hasGsap = typeof window.gsap !== 'undefined';
    var hasST = typeof window.ScrollTrigger !== 'undefined';
    if (hasGsap && hasST) gsap.registerPlugin(ScrollTrigger);

    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || typeof window.Lenis === 'undefined') return;

    // Without GSAP, Lenis runs its own requestAnimationFrame loop
    var lenis = new Lenis({
      lerp: 0.07,
      smoothWheel: true,
      syncTouch: false,
      autoRaf: !hasGsap
    });
    window.lenis = lenis;

    if (hasGsap) {
      if (hasST) lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(function (time) {
        lenis.raf(time * 1000);
      });
      gsap.ticker.lagSmoothing(0);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
} catch (error) {
  console.error('[ph-site] 01-site.js', error);
}

// 02-text-split.js
try {
/* TEXT SPLIT: heading reveals. Hooks: [data-split-reveal="blur|lines|words|chars"] (Heading component > Animation prop; "none" or empty = off), legacy [data-split="heading"] (default lines). Headings inside [data-footer-parallax="wrap"] start on the footer's position (config.footer). blur = words slide in from the left and fade from blurred to sharp, one by one. Hide-before-load CSS lives in Global Custom Code > Basics */
(function () {
  var config = {
    lines: { duration: 0.8, stagger: 0.08 },
    words: { duration: 0.6, stagger: 0.06 },
    chars: { duration: 0.4, stagger: 0.01 },
    blur: { duration: 1.1, stagger: 0.08 },
    intro: { duration: 1.2, stagger: 0.1, delay: 0.2 },  // lines that are in view on load
    footer: '60%'  // headings in the footer start when the footer's top reaches this point of the screen
  };
  var selector = '[data-split="heading" i], [data-split-reveal]:not([data-split-reveal=""]):not([data-split-reveal="none" i])';

  function show(el) {
    el.style.visibility = 'visible';
    el.style.opacity = '1';
  }

  function typeOf(el) {
    var type = (el.getAttribute('data-split-reveal') || 'lines').trim().toLowerCase();
    return config[type] && type !== 'intro' ? type : 'lines';
  }

  function init() {
    var headings = document.querySelectorAll(selector);
    if (!headings.length) return;

    var ready = window.gsap && window.ScrollTrigger && window.SplitText;
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // No libraries or reduced motion: never leave headings hidden
    if (!ready || reduce) {
      headings.forEach(show);
      return;
    }

    gsap.registerPlugin(SplitText, ScrollTrigger);

    headings.forEach(function (heading) {
      if (heading.dataset.splitInit) return;
      heading.dataset.splitInit = 'true';

      gsap.set(heading, { autoAlpha: 1 });

      var type = typeOf(heading);
      var blur = type === 'blur';
      var types =
        blur ? ['words'] :
        type === 'lines' ? ['lines'] :
        type === 'words' ? ['lines', 'words'] :
        ['lines', 'words', 'chars'];

      var options = {
        type: types.join(', '),
        autoSplit: true,
        linesClass: 'line',
        wordsClass: 'word',
        charsClass: 'letter',
        onSplit: function (instance) {
          var inView = heading.getBoundingClientRect().top < window.innerHeight * 0.8;
          var targets = blur ? instance.words : instance[type];
          // Safari cuts a blurred word off at its own box (tight line height: the bottom of g, p, y). Give the box room, the negative margin keeps the layout the same
          if (blur) gsap.set(targets, { padding: '0.3em 0.1em', margin: '-0.3em -0.1em' });
          var vars = blur
            ? { opacity: 0, x: '-0.5em', filter: 'blur(12px)', ease: 'power3.out', clearProps: 'filter,opacity,transform' }
            : { yPercent: 110, ease: 'expo.out' };
          vars.duration = config[type].duration;
          vars.stagger = config[type].stagger;
          vars.delay = inView ? 0.1 : 0;
          // Lines in view on load (the hero H1): the slower intro timing of the old site
          if (inView && type === 'lines') {
            vars.duration = config.intro.duration;
            vars.stagger = config.intro.stagger;
            vars.delay = config.intro.delay;
          }
          if (!inView) {
            // Inside the footer parallax the heading is still shifted when ScrollTrigger measures it, so time it on the footer itself
            var footer = heading.closest('[data-footer-parallax="wrap" i]');
            vars.scrollTrigger = {
              trigger: footer || heading,
              start: footer ? 'clamp(top ' + config.footer + ')' : 'clamp(top 80%)',
              once: true
            };
          }
          return gsap.from(targets, vars);
        }
      };
      if (!blur) options.mask = 'lines';

      SplitText.create(heading, options);
    });
  }

  function start() {
    var fonts = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    fonts.then(init);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
} catch (error) {
  console.error('[ph-site] 02-text-split.js', error);
}

// 03-article-reveal.js
try {
/* ARTICLE REVEAL (blog template): the white article card slides up from the bottom, then the copy inside fades in one by one. Hooks: [data-article-reveal="layout|card|sidebar"]. Desktop: the card is [data-article-reveal="card"]; tablet and down the whole layout is the white card, so the sidebar items join the copy. Hide-before-load CSS lives in Global Custom Code > Basics */
(function () {
  var config = {
    start: 0.5,
    card: { y: '8rem', duration: 1.1 },
    copy: { y: '1.5rem', duration: 0.8, stagger: 0.1, overlap: 0.5 }
  };

  function init() {
    var layout = document.querySelector('[data-article-reveal="layout" i]');
    var card = document.querySelector('[data-article-reveal="card" i]');
    if (!layout || !card || layout.dataset.revealInit) return;
    layout.dataset.revealInit = 'true';

    var sidebar = document.querySelector('[data-article-reveal="sidebar" i]');
    var boxes = [layout, card];

    function show() {
      boxes.forEach(function (el) {
        el.style.visibility = 'visible';
      });
    }

    // No GSAP or reduced motion: never leave the card hidden
    if (!window.gsap || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      show();
      return;
    }

    var stacked = window.matchMedia('(max-width: 991px)').matches;
    var box = stacked ? layout : card;

    var items = Array.prototype.slice.call(card.children);
    if (stacked && sidebar) items = items.concat(Array.prototype.slice.call(sidebar.children));
    items = items.filter(function (el) {
      return getComputedStyle(el).display !== 'none';
    });
    // Follow the visual order (tablet and down reorders intro and Ask AI)
    items.sort(function (a, b) {
      return a.getBoundingClientRect().top - b.getBoundingClientRect().top;
    });

    var tl = gsap.timeline({ paused: true, defaults: { ease: 'power3.out' } });
    tl.set(boxes, { visibility: 'visible' })
      .from(box, {
        y: config.card.y,
        opacity: 0,
        duration: config.card.duration,
        clearProps: 'transform,opacity'
      })
      .from(items, {
        y: config.copy.y,
        opacity: 0,
        duration: config.copy.duration,
        stagger: config.copy.stagger,
        clearProps: 'transform,opacity'
      }, '-=' + config.copy.overlap);

    var inView = box.getBoundingClientRect().top < window.innerHeight;
    if (inView || !window.ScrollTrigger) {
      gsap.delayedCall(config.start, function () {
        tl.play();
      });
    } else {
      gsap.registerPlugin(ScrollTrigger);
      ScrollTrigger.create({
        trigger: box,
        start: 'top 90%',
        once: true,
        onEnter: function () {
          tl.play();
        }
      });
    }
  }

  function start() {
    var fonts = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    fonts.then(init);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
} catch (error) {
  console.error('[ph-site] 03-article-reveal.js', error);
}

// 04-swiper-accessibility.js
try {
/* SWIPER ACCESSIBILITY: slides get role listitem inside role list. Hooks: [role="list"].swiper-wrapper */
(function () {
  function fixSwiperRoles() {
    document.querySelectorAll('[role="list"].swiper-wrapper').forEach(function (list) {
      list.querySelectorAll('[role="group"]').forEach(function (child) {
        child.setAttribute('role', 'listitem');
      });
    });
  }

  // Wait for Swiper init and Webflow render
  window.addEventListener('load', function () {
    setTimeout(fixSwiperRoles, 300);
  });
})();
} catch (error) {
  console.error('[ph-site] 04-swiper-accessibility.js', error);
}

// 05-cards-stagger.js
try {
/* CARDS STAGGER ON SCROLL. Hooks: [data-scroll-stagger="wrapper"], [data-scroll-stagger="item"]. Optional on the wrapper: [data-scroll-stagger-scrub="true"] = the cards slide up from the bottom one by one, tied to the scroll position; [data-scroll-stagger-amount] = delay between the cards in seconds (default 0.15 with scrub, 0.1 without). Higher = more difference between the cards */
(function () {
  var scrubConfig = {
    y: '8rem',
    stagger: 0.15,
    start: 'top bottom',
    end: 'top 60%'
  };

  function isOn(value) {
    return ['true', 'yes', '1'].indexOf((value || '').trim().toLowerCase()) !== -1;
  }

  function amountOf(wrapper, fallback) {
    var value = parseFloat(wrapper.getAttribute('data-scroll-stagger-amount'));
    return isNaN(value) || value < 0 ? fallback : value;
  }

  function init() {
    if (!window.gsap || !window.ScrollTrigger) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    gsap.registerPlugin(ScrollTrigger);

    gsap.utils.toArray('[data-scroll-stagger="wrapper" i]').forEach(function (wrapper) {
      var items = wrapper.querySelectorAll('[data-scroll-stagger="item" i]');
      if (!items.length) return;

      if (isOn(wrapper.getAttribute('data-scroll-stagger-scrub'))) {
        gsap.fromTo(items,
          { y: scrubConfig.y, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            ease: 'power2.out',
            stagger: amountOf(wrapper, scrubConfig.stagger),
            scrollTrigger: {
              trigger: wrapper,
              start: scrubConfig.start,
              end: scrubConfig.end,
              scrub: true
            }
          }
        );
        return;
      }

      gsap.fromTo(items,
        { y: '15%', opacity: 0 },
        {
          y: '0%',
          opacity: 1,
          stagger: amountOf(wrapper, 0.1),
          scrollTrigger: {
            trigger: wrapper,
            start: 'top bottom',
            end: 'top center',
            scrub: false
          }
        }
      );
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
} catch (error) {
  console.error('[ph-site] 05-cards-stagger.js', error);
}

// 06-fade-in.js
try {
/* FADE IN REVEAL ON SCROLL. Hooks: [data-scroll-fade] */
(function () {
  function init() {
    if (!window.gsap || !window.ScrollTrigger) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    gsap.registerPlugin(ScrollTrigger);

    gsap.utils.toArray('[data-scroll-fade]').forEach(function (el) {
      gsap.fromTo(el,
        { opacity: 0, y: 20 },
        {
          opacity: 1,
          y: 0,
          duration: 1.3,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: el,
            start: 'top 80%',
            toggleActions: 'play none none none'
          }
        }
      );
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
} catch (error) {
  console.error('[ph-site] 06-fade-in.js', error);
}

// 07-divider.js
try {
/* DIVIDER GROW REVEAL. Hooks: [data-scroll-divider] (legacy: .divider-horizontal) */
(function () {
  function init() {
    if (!window.gsap || !window.ScrollTrigger) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    gsap.registerPlugin(ScrollTrigger);

    gsap.utils.toArray('[data-scroll-divider], .divider-horizontal').forEach(function (divider) {
      gsap.fromTo(divider,
        { width: '0%' },
        {
          width: '100%',
          duration: 1.3,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: divider,
            start: 'top 90%',
            toggleActions: 'play none none reverse'
          }
        }
      );
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
} catch (error) {
  console.error('[ph-site] 07-divider.js', error);
}

// 08-parallax-images.js
try {
/* PARALLAX IMAGES. Hooks: [data-img-parallax="trigger"] with [data-animation="true"], child [data-img-parallax="target"]; optional [data-parallax] strength in % (default 9), [data-direction="reverse"]. Reveal mode (used in the CTA: the gradient slides out from under the section above): set [data-parallax-from] and [data-parallax-to] (y in % of the target, e.g. -33 and 0) and optionally [data-parallax-end] (ScrollTrigger end, default "bottom top"; "top top" = done when the section reaches the top) */
(function () {
  function isOn(value) {
    return ['true', 'yes', '1'].indexOf((value || '').trim().toLowerCase()) !== -1;
  }

  function init() {
    if (!window.gsap || !window.ScrollTrigger) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    gsap.registerPlugin(ScrollTrigger);

    gsap.utils.toArray('[data-img-parallax="trigger" i]').forEach(function (trigger) {
      if (!isOn(trigger.getAttribute('data-animation'))) return;
      var target = trigger.querySelector('[data-img-parallax="target" i]');
      if (!target) return;

      var strength = parseFloat(trigger.getAttribute('data-parallax')) || 9;
      var direction = (trigger.getAttribute('data-direction') || '').trim().toLowerCase() === 'reverse' ? -1 : 1;
      var from = parseFloat(trigger.getAttribute('data-parallax-from'));
      var to = parseFloat(trigger.getAttribute('data-parallax-to'));
      if (isNaN(from) || isNaN(to)) {
        from = strength * direction;
        to = -strength * direction;
      }
      var end = (trigger.getAttribute('data-parallax-end') || 'bottom top').trim();

      gsap.fromTo(target,
        { y: from + '%' },
        {
          y: to + '%',
          ease: 'none',
          scrollTrigger: {
            trigger: trigger,
            start: 'top bottom',
            end: end,
            scrub: true,
            invalidateOnRefresh: true
          }
        }
      );
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
} catch (error) {
  console.error('[ph-site] 08-parallax-images.js', error);
}

// 09-article-toc.js
try {
/* ARTICLE: table of contents from rich text H2s + Ask AI summary links. Hooks: [data-toc="content"], [data-toc="list"], [data-toc="wrapper"], [data-ask-ai="chatgpt|claude|perplexity|gemini"]. Styles: .article_toc-link, .article_toc-number, .is-active. Long lists scroll inside the fixed-height .article_toc-list; the script keeps the active link in view and sets data-toc-fade (none|bottom|top|both) for the edge fade in the Blog posts Template embed. The sample link in the list on the canvas keeps these classes in use (so a style clean-up can't delete them); it is removed on load */
(function () {
  function slugify(text) {
    return text.toLowerCase().trim().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-');
  }

  function buildToc() {
    var content = document.querySelector('[data-toc="content" i]');
    var list = document.querySelector('[data-toc="list" i]');
    var wrapper = document.querySelector('[data-toc="wrapper" i]');
    if (!content || !list) return;

    var headings = content.querySelectorAll('h2');
    if (!headings.length) {
      if (wrapper) wrapper.style.display = 'none';
      return;
    }

    list.textContent = '';
    var links = [];
    headings.forEach(function (heading, i) {
      if (!heading.id) heading.id = slugify(heading.textContent) || 'section-' + (i + 1);
      var link = document.createElement('a');
      link.className = 'article_toc-link';
      link.href = '#' + heading.id;
      var number = document.createElement('span');
      number.className = 'article_toc-number';
      number.textContent = String(i + 1).padStart(2, '0');
      var title = document.createElement('span');
      title.textContent = heading.textContent;
      link.appendChild(number);
      link.appendChild(title);
      list.appendChild(link);
      links.push(link);
    });
    links[0].classList.add('is-active');

    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function updateFade() {
      var max = list.scrollHeight - list.clientHeight;
      var state = 'none';
      if (max > 2) {
        var atTop = list.scrollTop <= 4;
        var atBottom = list.scrollTop >= max - 4;
        state = atTop ? 'bottom' : atBottom ? 'top' : 'both';
      }
      list.setAttribute('data-toc-fade', state);
    }
    var animFrame = 0;
    var revealTimer = 0;
    function animateTo(target) {
      cancelAnimationFrame(animFrame);
      var max = list.scrollHeight - list.clientHeight;
      target = Math.max(0, Math.min(max, target));
      if (reduceMotion || Math.abs(target - list.scrollTop) < 2) {
        list.scrollTop = target;
        return;
      }
      var from = list.scrollTop;
      var start = performance.now();
      var duration = 450;
      function step(now) {
        var t = Math.min(1, (now - start) / duration);
        var eased = 1 - Math.pow(1 - t, 3);
        list.scrollTop = from + (target - from) * eased;
        if (t < 1) animFrame = requestAnimationFrame(step);
      }
      animFrame = requestAnimationFrame(step);
    }
    function reveal(link) {
      // Wait until the active link settles (fast page scrolls pass many headings), then move once
      clearTimeout(revealTimer);
      revealTimer = setTimeout(function () {
        if (list.scrollHeight - list.clientHeight <= 2) return;
        var box = list.getBoundingClientRect();
        var rect = link.getBoundingClientRect();
        var pad = 56;
        if (rect.top >= box.top + pad && rect.bottom <= box.bottom - pad) return;
        animateTo(list.scrollTop + (rect.top - box.top) - (list.clientHeight - rect.height) / 2);
      }, 160);
    }
    list.addEventListener('scroll', updateFade, { passive: true });
    window.addEventListener('resize', updateFade);
    updateFade();

    // Active heading = the last one above the 30% line of the viewport. Computed from the scroll position
    // (not from observer entries), so fast or momentum scrolling can never set an earlier heading
    var activeIndex = 0;
    var ticking = false;
    function updateActive() {
      ticking = false;
      var line = window.innerHeight * 0.3;
      var index = 0;
      for (var i = 0; i < headings.length; i++) {
        if (headings[i].getBoundingClientRect().top <= line) index = i;
        else break;
      }
      if (index === activeIndex) return;
      activeIndex = index;
      links.forEach(function (link, i) {
        link.classList.toggle('is-active', i === index);
      });
      reveal(links[index]);
    }
    function onScroll() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(updateActive);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    updateActive();
  }

  function setAskAi() {
    var buttons = document.querySelectorAll('[data-ask-ai]');
    if (!buttons.length) return;
    var prompt = encodeURIComponent('Summarize this article in 5 bullet points and list the key takeaways: ' + window.location.href);
    var urls = {
      chatgpt: 'https://chatgpt.com/?q=',
      claude: 'https://claude.ai/new?q=',
      perplexity: 'https://www.perplexity.ai/search?q=',
      gemini: 'https://www.google.com/search?udm=50&q='
    };
    buttons.forEach(function (button) {
      var tool = (button.getAttribute('data-ask-ai') || '').trim().toLowerCase();
      if (urls[tool]) button.href = urls[tool] + prompt;
    });
  }

  function init() {
    buildToc();
    setAskAi();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
} catch (error) {
  console.error('[ph-site] 09-article-toc.js', error);
}

// 10-blog.js
try {
/* BLOG: category filter + numbered pagination for the blog overview. Hooks: [data-blog="list"] with [data-blog-per-page] (default 9), [data-blog="item"], [data-blog="category"] inside each card, [data-blog-filter="All|<Category>"] with [data-blog="count"] inside, [data-blog="pagination"] holding one [data-blog="page"] and one [data-blog="gap"] as templates. Styles: .blog_page, .blog_page.is-active, .blog_page-gap; the active filter reuses the Blog filter Active variant class */
(function () {
  function init() {
    var list = document.querySelector('[data-blog="list" i]');
    if (!list || list.dataset.blogReady) return;
    var items = Array.prototype.slice.call(list.querySelectorAll('[data-blog="item" i]'));
    if (!items.length) return;
    list.dataset.blogReady = 'true';

    var perPage = Math.max(1, parseInt(list.getAttribute('data-blog-per-page'), 10) || 9);
    var filters = Array.prototype.slice.call(document.querySelectorAll('[data-blog-filter]'));
    var pagination = document.querySelector('[data-blog="pagination" i]');
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!list.id) list.id = 'blog-list';

    // Templates for the page buttons and the gap, taken from the native markup
    var pageTemplate = null;
    var gapTemplate = null;
    if (pagination) {
      var firstPage = pagination.querySelector('[data-blog="page" i]');
      var firstGap = pagination.querySelector('[data-blog="gap" i]');
      if (firstPage) {
        pageTemplate = firstPage.cloneNode(true);
        pageTemplate.classList.remove('is-active');
        pageTemplate.removeAttribute('aria-current');
      }
      if (firstGap) gapTemplate = firstGap.cloneNode(true);
    }

    // The filter set to the Active variant in the Designer gives the variant class to toggle
    var activeClass = '';
    filters.forEach(function (filter) {
      filter.classList.forEach(function (name) {
        if (!activeClass && name.indexOf('w-variant-') === 0) activeClass = name;
      });
    });

    function clean(text) {
      return (text || '').trim().toLowerCase();
    }

    var categories = items.map(function (item) {
      var el = item.querySelector('[data-blog="category" i]');
      return el ? clean(el.textContent) : '';
    });

    function valueOf(filter) {
      return clean(filter.getAttribute('data-blog-filter')) || 'all';
    }

    function matches(value) {
      return items.filter(function (item, i) {
        return value === 'all' || categories[i] === value;
      });
    }

    // Counts per filter, from the posts on the page. A filter without posts is disabled ([aria-disabled="true"], dimmed and not clickable via Global Custom Code > Basics)
    filters.forEach(function (filter) {
      var total = matches(valueOf(filter)).length;
      var count = filter.querySelector('[data-blog="count" i]');
      if (count) count.textContent = String(total);
      if (total === 0) {
        filter.setAttribute('aria-disabled', 'true');
        filter.setAttribute('tabindex', '-1');
      }
    });

    var activeFilter = 'all';
    var page = 1;

    function pageNumbers(total, current) {
      var i;
      if (total <= 5) {
        var all = [];
        for (i = 1; i <= total; i++) all.push(i);
        return all;
      }
      var set = [1, total, current - 1, current, current + 1];
      if (current <= 3) set.push(2, 3);
      if (current >= total - 2) set.push(total - 1, total - 2);
      var sorted = set.filter(function (n, idx) {
        return n >= 1 && n <= total && set.indexOf(n) === idx;
      }).sort(function (a, b) { return a - b; });
      var out = [];
      sorted.forEach(function (n, idx) {
        if (idx && n - sorted[idx - 1] > 1) out.push('gap');
        out.push(n);
      });
      return out;
    }

    function renderPagination(totalPages) {
      if (!pagination) return;
      pagination.innerHTML = '';
      if (totalPages <= 1 || !pageTemplate) {
        pagination.style.display = 'none';
        pagination.removeAttribute('role');
        pagination.removeAttribute('aria-label');
        return;
      }
      pagination.style.display = '';
      pagination.setAttribute('role', 'navigation');
      pagination.setAttribute('aria-label', 'Blog pages');
      pageNumbers(totalPages, page).forEach(function (n) {
        if (n === 'gap') {
          if (gapTemplate) pagination.appendChild(gapTemplate.cloneNode(true));
          return;
        }
        var btn = pageTemplate.cloneNode(true);
        btn.textContent = String(n);
        btn.setAttribute('aria-label', 'Page ' + n);
        btn.setAttribute('aria-controls', list.id);
        if (n === page) {
          btn.classList.add('is-active');
          btn.setAttribute('aria-current', 'page');
        }
        btn.addEventListener('click', function () {
          if (n !== page) goToPage(n);
        });
        pagination.appendChild(btn);
      });
    }

    function render() {
      var visible = matches(activeFilter);
      var totalPages = Math.max(1, Math.ceil(visible.length / perPage));
      page = Math.min(Math.max(1, page), totalPages);
      var start = (page - 1) * perPage;
      var onPage = visible.slice(start, start + perPage);
      items.forEach(function (item) {
        item.style.display = onPage.indexOf(item) === -1 ? 'none' : '';
      });
      renderPagination(totalPages);
      if (window.ScrollTrigger) ScrollTrigger.refresh();
    }

    // Fade the list out, swap the items, fade the new items in. Instant with reduced motion or without GSAP.
    function swap(animate) {
      if (!window.gsap || !animate || reduce.matches) {
        render();
        return;
      }
      gsap.killTweensOf(list);
      gsap.killTweensOf(items);
      gsap.to(list, {
        opacity: 0,
        duration: 0.2,
        ease: 'power1.out',
        onComplete: function () {
          render();
          var shown = items.filter(function (item) { return item.style.display !== 'none'; });
          gsap.set(list, { opacity: 1 });
          gsap.fromTo(shown,
            { opacity: 0, y: '0.75rem' },
            { opacity: 1, y: 0, duration: 0.45, ease: 'power2.out', stagger: 0.04, clearProps: 'opacity,transform' }
          );
        }
      });
    }

    function scrollToList() {
      var rect = list.getBoundingClientRect();
      if (rect.top >= 0) return;
      var top = rect.top + window.scrollY - 140;
      if (window.lenis && typeof window.lenis.scrollTo === 'function') {
        window.lenis.scrollTo(top, { immediate: reduce.matches });
      } else {
        window.scrollTo({ top: top, behavior: reduce.matches ? 'auto' : 'smooth' });
      }
    }

    function goToPage(n) {
      page = n;
      swap(true);
      scrollToList();
    }

    function setFilter(value, animate) {
      activeFilter = value;
      page = 1;
      filters.forEach(function (filter) {
        var on = valueOf(filter) === activeFilter;
        if (activeClass) filter.classList.toggle(activeClass, on);
        filter.classList.toggle('w--current', on);
        filter.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      swap(animate);
    }

    filters.forEach(function (filter) {
      filter.setAttribute('role', 'button');
      filter.setAttribute('aria-controls', list.id);
      filter.addEventListener('click', function (event) {
        event.preventDefault();
        if (filter.getAttribute('aria-disabled') === 'true') return;
        var value = valueOf(filter);
        if (value !== activeFilter) setFilter(value, true);
      });
    });

    setFilter('all', false);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
} catch (error) {
  console.error('[ph-site] 10-blog.js', error);
}

// 11-sticky-title.js
try {
/* STICKY TITLE (based on Osmo Supply: Sticky Title Scroll Effect): stacked headings in a sticky container appear word by word while scrolling, each word sliding in from the left and fading from blurred to sharp (same motion as the blog H1). Every heading except the last disappears again from the end before the next one comes in. Hooks: [data-sticky-title="wrap"] (tall scroll area holding a sticky container), [data-sticky-title="heading"] (the heading itself, or a wrapper around a Heading component). All headings are hidden by the CSS in Global Custom Code > Basics until this script has split them, so the first heading does not flash on load */
(function () {
  var config = {
    revealDuration: 0.7,
    fadeOutDuration: 0.7,
    overlapOffset: 0.15,
    slide: '0.5em',
    blur: 'blur(12px)',
    start: 'top 40%',
    end: 'bottom bottom'
  };

  function initStickyTitleScroll() {
    var wraps = document.querySelectorAll('[data-sticky-title="wrap" i]');
    if (!wraps.length) return;

    // No libraries: never leave the headings hidden (the CSS hides them until this script runs)
    if (!window.gsap || !window.ScrollTrigger || !window.SplitText) {
      document.querySelectorAll('[data-sticky-title="heading" i]').forEach(function (heading) {
        heading.style.visibility = 'visible';
      });
      return;
    }

    gsap.registerPlugin(ScrollTrigger, SplitText);

    wraps.forEach(function (wrap) {
      if (wrap.dataset.stickyTitleInit) return;
      wrap.dataset.stickyTitleInit = 'true';

      var headings = Array.prototype.slice.call(wrap.querySelectorAll('[data-sticky-title="heading" i]'));

      var masterTl = gsap.timeline({
        scrollTrigger: {
          trigger: wrap,
          start: config.start,
          end: config.end,
          scrub: true
        }
      });

      headings.forEach(function (heading, index) {
        // Split the heading itself, or the heading inside a wrapper (Heading component)
        var target = heading.matches('h1, h2, h3, h4, h5, h6, p')
          ? heading
          : (heading.querySelector('h1, h2, h3, h4, h5, h6, p') || heading);

        // Save original heading content for screen readers
        target.setAttribute('aria-label', target.textContent);

        var split = new SplitText(target, { type: 'words', wordsClass: 'word' });

        // Safari cuts a blurred word off at its own box (tight line height: the bottom of g, p, y). Give the box room, the negative margin keeps the layout the same
        gsap.set(split.words, { padding: '0.3em 0.1em', margin: '-0.3em -0.1em' });

        // Hide all the separate words from screen readers
        split.words.forEach(function (word) {
          word.setAttribute('aria-hidden', 'true');
        });

        // Reset visibility on the stacked headings
        gsap.set(heading, { visibility: 'visible' });

        // Words slide in from the left and fade from blurred to sharp, one by one
        var headingTl = gsap.timeline();
        headingTl.from(split.words, {
          opacity: 0,
          x: '-' + config.slide,
          filter: config.blur,
          ease: 'power3.out',
          stagger: { amount: config.revealDuration, from: 'start' },
          duration: config.revealDuration
        });

        // Every heading except the last one blurs out again, last word first
        if (index < headings.length - 1) {
          headingTl.to(split.words, {
            opacity: 0,
            x: config.slide,
            filter: config.blur,
            ease: 'power3.in',
            stagger: { amount: config.fadeOutDuration, from: 'end' },
            duration: config.fadeOutDuration
          });
        }

        // Overlap the start of the next heading's fade-in a little
        if (index === 0) {
          masterTl.add(headingTl);
        } else {
          masterTl.add(headingTl, '-=' + config.overlapOffset);
        }
      });
    });
  }

  function start() {
    var fonts = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    fonts.then(initStickyTitleScroll);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
} catch (error) {
  console.error('[ph-site] 11-sticky-title.js', error);
}

// 12-cases-wheel.js
try {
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
} catch (error) {
  console.error('[ph-site] 12-cases-wheel.js', error);
}

// 13-compare-toggle.js
try {
/* COMPARE TOGGLE (based on Osmo Supply: Toggle Switch): segmented toggle where each button keeps its own width; the pill slides to the selected button and grows or shrinks to its width. It switches one chart between options: the bars grow and shrink, and the label at the end of each bar and the legend text move up and out while the new text comes up from below. Hooks: [data-toggle-init] (toggle wrapper, position relative), [data-toggle-bg] (the pill, absolute at the left edge; the script sets its position and width), [data-toggle-btn] (each button; [data-toggle-active] = selected on load, [data-toggle-legend] = legend text for that option). In the same section: [data-toggle-legend-target] (legend text that changes), [data-compare-bar] with [data-compare-width-2], [data-compare-width-3] (bar width per option, e.g. 45%), [data-compare-text] with [data-compare-text-2], [data-compare-text-3] (label per option). Option 1 values are the bar width and label on the page itself; an empty value keeps option 1. Swipe (touch screens): [data-compare-swipe] on the chart card in the same section; swipe left for the next option, right for the previous one. The card follows the finger a little and springs back; at the first or last option it only gives a small rubber-band pull */
(function () {
  var config = {
    pillDuration: 0.5,
    pillEase: 'power4.inOut',
    barDuration: 0.8,
    barEase: 'expo.out',
    labelOut: 0.25,   // seconds the old text takes to move up and out (bar labels and legend)
    labelIn: 0.45,    // seconds the new text takes to come up from below
    labelShift: 100,  // how far the texts travel, in % of their own height
    swipeMin: 40,     // px a swipe must travel to switch option
    swipeDrag: 0.25,  // how much the card follows the finger
    swipeEdge: 0.08,  // follow amount when there is no option in that direction
    swipeBack: 0.5    // seconds for the card to spring back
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

      // Swipe on the chart card (touch only): left = next option, right = previous
      slice(scope.querySelectorAll('[data-compare-swipe]')).forEach(function (area) {
        var startX = 0;
        var startY = 0;
        var dx = 0;
        var tracking = false;
        var horizontal = null;

        area.style.touchAction = 'pan-y';

        function target(delta) {
          return activeIndex + (delta < 0 ? 1 : -1);
        }

        area.addEventListener('touchstart', function (event) {
          if (event.touches.length !== 1) return;
          tracking = true;
          horizontal = null;
          dx = 0;
          startX = event.touches[0].clientX;
          startY = event.touches[0].clientY;
          if (animate) gsap.killTweensOf(area, 'x');
        }, { passive: true });

        area.addEventListener('touchmove', function (event) {
          if (!tracking) return;
          var x = event.touches[0].clientX - startX;
          var y = event.touches[0].clientY - startY;
          if (horizontal === null) {
            if (Math.abs(x) < 8 && Math.abs(y) < 8) return;
            horizontal = Math.abs(x) > Math.abs(y);
            if (!horizontal) {
              tracking = false;
              return;
            }
          }
          dx = x;
          if (animate) {
            var next = target(dx);
            var edge = next < 0 || next >= count;
            gsap.set(area, { x: dx * (edge ? config.swipeEdge : config.swipeDrag) });
          }
        }, { passive: true });

        function end() {
          if (!tracking) return;
          tracking = false;
          if (horizontal) {
            var next = target(dx);
            if (Math.abs(dx) >= config.swipeMin && next >= 0 && next < count) setActive(next, animate);
          }
          if (animate) gsap.to(area, { x: 0, duration: config.swipeBack, ease: 'power3.out' });
        }

        area.addEventListener('touchend', end);
        area.addEventListener('touchcancel', end);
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
} catch (error) {
  console.error('[ph-site] 13-compare-toggle.js', error);
}

// 14-accordion.js
try {
/* ACCORDION: native details/summary (Accordion component). The answer opens with a height animation and slides up as a block; on close it slides back down as a block while the item folds shut. Hooks: [data-accordion="item"] (the details element), [data-accordion="wrap"] (height animates), [data-accordion="answer"] (slides up and down). While closing the item gets [data-state="closing"]. Plus/minus CSS lives in Global Custom Code > Basics. Without GSAP or with reduced motion the native toggle stays */
(function () {
  var config = {
    openDuration: 0.6,
    closeDuration: 0.45,
    slide: '1.5rem'   // how far the answer slides up while it opens, and back down while it closes
  };

  function init() {
    if (!window.gsap) return;
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

    document.querySelectorAll('[data-accordion="item" i]').forEach(function (item) {
      if (item.dataset.accordionInit) return;
      var toggle = item.querySelector('summary');
      var wrap = item.querySelector('[data-accordion="wrap" i]');
      var answer = item.querySelector('[data-accordion="answer" i]');
      if (!toggle || !wrap || !answer) return;
      item.dataset.accordionInit = 'true';

      function refresh() {
        if (window.ScrollTrigger) ScrollTrigger.refresh();
      }

      toggle.addEventListener('click', function (event) {
        if (reduce.matches) return;
        event.preventDefault();
        gsap.killTweensOf([wrap, answer]);
        var closing = item.getAttribute('data-state') === 'closing';

        // Open (or reopen while closing): the wrap grows to its full height, the answer slides up into place
        if (!item.open || closing) {
          var from = item.open ? wrap.offsetHeight : 0;
          item.open = true;
          item.removeAttribute('data-state');
          gsap.fromTo(wrap,
            { height: from },
            { height: 'auto', duration: config.openDuration, ease: 'power3.out', clearProps: 'height', onComplete: refresh }
          );
          gsap.to(answer,
            { startAt: closing ? {} : { y: config.slide, opacity: 0 }, y: 0, opacity: 1, duration: config.openDuration, ease: 'power3.out', clearProps: 'transform,opacity' }
          );
          return;
        }

        // Close: the answer slides back down as a block and fades, the wrap folds shut, then the details element closes
        item.setAttribute('data-state', 'closing');
        gsap.to(answer, { y: config.slide, opacity: 0, duration: config.closeDuration, ease: 'power3.inOut' });
        gsap.fromTo(wrap,
          { height: wrap.offsetHeight },
          {
            height: 0,
            duration: config.closeDuration,
            ease: 'power3.inOut',
            onComplete: function () {
              item.open = false;
              item.removeAttribute('data-state');
              gsap.set([wrap, answer], { clearProps: 'height,transform,opacity' });
              refresh();
            }
          }
        );
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
} catch (error) {
  console.error('[ph-site] 14-accordion.js', error);
}

// 15-anchor-offset.js
try {
/* ANCHOR OFFSET: in-page links (href="#id") stop at the target's scroll-margin-top, set natively on the target's class (e.g. card-step_component = 6rem). Webflow's own anchor scroll ignores scroll-margin, so this takes over: smooth via Lenis, native scrollIntoView with reduced motion. Tab links are left to Webflow. Hooks: none */
(function () {
  var config = {
    duration: 1.2
  };

  function targetOf(link) {
    var href = link.getAttribute('href') || '';
    if (href.length < 2 || href.charAt(0) !== '#') return null;
    try {
      return document.getElementById(decodeURIComponent(href.slice(1)));
    } catch (error) {
      return null;
    }
  }

  function init() {
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

    document.querySelectorAll('a[href^="#"]').forEach(function (link) {
      if (link.dataset.anchorInit) return;
      if (link.matches('.w-tab-link, [data-w-tab], [role="tab"]')) return;
      if (link.closest('.w-tab-menu')) return;
      link.dataset.anchorInit = 'true';

      link.addEventListener('click', function (event) {
        var target = targetOf(link);
        if (!target) return;
        event.preventDefault();
        // Keep Webflow's own anchor scroll (on the document) from running as well
        event.stopPropagation();

        var margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
        var top = target.getBoundingClientRect().top + window.scrollY - margin;

        if (window.lenis && typeof window.lenis.scrollTo === 'function' && !reduce.matches) {
          window.lenis.scrollTo(top, { duration: config.duration });
        } else {
          target.scrollIntoView({ behavior: reduce.matches ? 'auto' : 'smooth' });
        }
        if (history.pushState) history.pushState(null, '', '#' + target.id);
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
} catch (error) {
  console.error('[ph-site] 15-anchor-offset.js', error);
}

// 16-shader-bg.js
try {
/* SHADER BG: animated WebGL glow (orange flares on a dark base) drawn on a canvas that the script puts inside each [data-shader-bg] element. Used in the CTA section (.cta_shader over the background image, mix-blend-mode screen set natively on the class) and the problem section (.problem_shader in place of the mountain image, inside the parallax mover). Settings in CONFIG. Pauses off screen; static with prefers-reduced-motion. Hooks: [data-shader-bg] */
(function(){
  var CONFIG = {"bg":"#0b0706","c1":"#a4522a","c2":"#d9582f","c3":"#a0301f","speed":0.74,"scale":1,"size":0.99,"warp":0,"intensity":0.61,"grain":0.02,"vignette":0.22,"rotation":-180,"offsetX":-0.59,"offsetY":0.06,"seed":0,"quality":0.55,"flares":5,"drift":0.95,"pulse":0.48,"spread":0.2};
  var ShaderBG = function ShaderBG(host, opts) {
  var DEF = {bg:'#0b0706',c1:'#a4522a',c2:'#d9582f',c3:'#a0301f',speed:0.35,scale:1,size:0.9,warp:0.2,intensity:1.05,grain:0.035,vignette:0.35,rotation:0,offsetX:0,offsetY:0,seed:0,quality:0.6,flares:7,drift:0.5,pulse:0.4,spread:1,paused:false};
  var cfg = {}, k;
  for (k in DEF) cfg[k] = DEF[k];
  for (k in opts) cfg[k] = opts[k];

  var canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none;z-index:-1;';
  if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
  host.style.isolation = 'isolate';
  host.insertBefore(canvas, host.firstChild);

  var gl = canvas.getContext('webgl', {antialias:false, alpha:false, depth:false, stencil:false, powerPreference:'low-power'});
  if (!gl) { host.style.backgroundColor = cfg.bg; return {set:function(){}, destroy:function(){ canvas.remove(); }}; }

  var VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  var FS = [
    'precision highp float;',
    'uniform vec2 uRes;uniform vec2 uOff;uniform float uT,uScale,uSize,uWarp,uInt,uGrain,uVig,uRot,uSeed;',
    'uniform vec3 uBg,uC1,uC2,uC3;uniform float uCount,uDrift,uPulse,uSpread;',
    'float h1(float n){return fract(sin(n*127.1+uSeed*13.7)*43758.5453);}',
    'vec3 m289(vec3 x){return x-floor(x*(1./289.))*289.;}vec2 m289(vec2 x){return x-floor(x*(1./289.))*289.;}',
    'vec3 perm(vec3 x){return m289(((x*34.)+1.)*x);}',
    'float sn(vec2 v){const vec4 C=vec4(.211324865405187,.366025403784439,-.577350269189626,.024390243902439);',
    'vec2 i=floor(v+dot(v,C.yy));vec2 x0=v-i+dot(i,C.xx);vec2 i1=(x0.x>x0.y)?vec2(1.,0.):vec2(0.,1.);',
    'vec4 x12=x0.xyxy+C.xxzz;x12.xy-=i1;i=m289(i);',
    'vec3 p=perm(perm(i.y+vec3(0.,i1.y,1.))+i.x+vec3(0.,i1.x,1.));',
    'vec3 m=max(.5-vec3(dot(x0,x0),dot(x12.xy,x12.xy),dot(x12.zw,x12.zw)),0.);m=m*m;m=m*m;',
    'vec3 x=2.*fract(p*C.www)-1.;vec3 h=abs(x)-.5;vec3 ox=floor(x+.5);vec3 a0=x-ox;',
    'm*=1.79284291400159-.85373472095314*(a0*a0+h*h);vec3 g;g.x=a0.x*x0.x+h.x*x0.y;g.yz=a0.yz*x12.xz+h.yz*x12.yw;',
    'return 130.*dot(m,g);}',
    'float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<3;i++){v+=a*sn(p);p=p*2.03+17.1;a*=.5;}return v;}',
    'mat2 rot(float a){float s=sin(a),c=cos(a);return mat2(c,-s,s,c);}',
    'float blob(vec2 p,vec2 c,vec2 r,float a){vec2 d=rot(a)*(p-c);d/=r;return exp(-dot(d,d));}',
    'float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}',
    'vec3 scr(vec3 a,vec3 b){return 1.-(1.-a)*(1.-clamp(b,0.,1.));}',
    'void main(){',
    ' vec2 uv=gl_FragCoord.xy/uRes;float asp=uRes.x/uRes.y;',
    ' vec2 p=uv-.5;p.x*=asp;p=rot(uRot)*p;p=p/uScale-uOff;',
    ' float t=uT+uSeed*37.;float R=.5*asp;',
    ' vec2 q=vec2(fbm(p*1.1+vec2(uSeed,t*.15)),fbm(p*1.1+vec2(5.2-uSeed,-t*.12)));',
    ' vec2 w=p+uWarp*q;float s=uSize;',
    ' float n=.75+.5*(fbm(w*1.6+t*.05)*.5+.5);',
    ' vec3 col=uBg;',
    ' float amb=blob(w,vec2(R*.35+.1*sin(t*.13),0.),vec2(.8,.6)*s,0.);',
    ' col=scr(col,uC3*.25*amb*uInt);',
    ' for(int i=0;i<16;i++){',
    '  if(float(i)>=uCount)break;',
    '  float fi=float(i)+1.;',
    '  float a=h1(fi*1.3),b=h1(fi*2.7),c=h1(fi*4.1),d=h1(fi*5.9),e=h1(fi*7.3),f=h1(fi*9.1);',
    '  vec2 base=vec2((a*2.-1.)*R*uSpread,(b-.5)*.8*uSpread);',
    '  vec2 mv=vec2(sin(t*(.25+.35*c)+d*6.283)*.6,cos(t*(.2+.3*e)+f*6.283)*.4)*uDrift;',
    '  vec2 r=vec2(.22+.3*c,.07+.12*e)*s;',
    '  float ang=-.9+1.2*d+.5*sin(t*(.15+.2*a)+b*6.283)*uDrift;',
    '  float br=(.75+.25*f)*(1.-uPulse*.5+uPulse*.5*sin(t*(.3+.4*b)+a*6.283));',
    '  float k=blob(w,base+mv,r,ang)*n*br;',
    '  float pick=h1(fi*11.7);',
    '  vec3 cc=pick<.34?uC1:(pick<.67?uC2:uC3);',
    '  col=scr(col,cc*k*uInt);',
    ' }',
    ' vec2 vv=uv-.5;vv.x*=.8;col*=1.-uVig*smoothstep(.25,.85,length(vv));',
    ' col+=(hash(gl_FragCoord.xy+fract(uT*3.7)*391.)-.5)*uGrain;',
    ' gl_FragColor=vec4(clamp(col,0.,1.),1.);',
    '}'
  ].join('\n');

  function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(s)); return s; }
  var prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(prog);
  gl.useProgram(prog);
  var buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,3,-1,-1,3]), gl.STATIC_DRAW);
  var loc = gl.getAttribLocation(prog, 'a');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  var U = {};
  ['uRes','uOff','uT','uScale','uSize','uWarp','uInt','uGrain','uVig','uRot','uSeed','uCount','uDrift','uPulse','uSpread','uBg','uC1','uC2','uC3'].forEach(function(n){ U[n] = gl.getUniformLocation(prog, n); });

  function rgb(hex) { hex = String(hex).replace('#',''); if (hex.length === 3) hex = hex.replace(/(.)/g,'$1$1'); var v = parseInt(hex,16) || 0; return [(v>>16&255)/255,(v>>8&255)/255,(v&255)/255]; }

  var t = 0, last = performance.now(), visible = true, dirty = true, raf = 0, dead = false;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function resize() {
    var q = Math.max(0.2, Math.min(1, +cfg.quality));
    var w = Math.max(1, Math.round(host.clientWidth * q)), h = Math.max(1, Math.round(host.clientHeight * q));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0,0,w,h); dirty = true; }
  }
  function draw() {
    gl.uniform2f(U.uRes, canvas.width, canvas.height);
    gl.uniform2f(U.uOff, +cfg.offsetX, +cfg.offsetY);
    gl.uniform1f(U.uT, t);
    gl.uniform1f(U.uScale, Math.max(0.05, +cfg.scale));
    gl.uniform1f(U.uSize, Math.max(0.05, +cfg.size));
    gl.uniform1f(U.uWarp, +cfg.warp);
    gl.uniform1f(U.uInt, +cfg.intensity);
    gl.uniform1f(U.uGrain, +cfg.grain);
    gl.uniform1f(U.uVig, +cfg.vignette);
    gl.uniform1f(U.uRot, (+cfg.rotation) * Math.PI / 180);
    gl.uniform1f(U.uSeed, +cfg.seed);
    gl.uniform1f(U.uCount, Math.round(+cfg.flares));
    gl.uniform1f(U.uDrift, +cfg.drift);
    gl.uniform1f(U.uPulse, +cfg.pulse);
    gl.uniform1f(U.uSpread, +cfg.spread);
    gl.uniform3fv(U.uBg, rgb(cfg.bg));
    gl.uniform3fv(U.uC1, rgb(cfg.c1));
    gl.uniform3fv(U.uC2, rgb(cfg.c2));
    gl.uniform3fv(U.uC3, rgb(cfg.c3));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    dirty = false;
  }
  function frame(now) {
    if (dead) return;
    raf = requestAnimationFrame(frame);
    var dt = Math.min((now - last) / 1000, 0.1); last = now;
    if (!visible) return;
    var moving = !cfg.paused && !reduce && +cfg.speed > 0;
    if (moving) t += dt * cfg.speed;
    if (moving || dirty) draw();
  }

  var ro = window.ResizeObserver ? new ResizeObserver(resize) : null;
  if (ro) ro.observe(host); else window.addEventListener('resize', resize);
  var io = window.IntersectionObserver ? new IntersectionObserver(function(e){ visible = e[0].isIntersecting; }) : null;
  if (io) io.observe(host);
  resize();
  raf = requestAnimationFrame(frame);

  return {
    set: function(o) { for (var k in o) cfg[k] = o[k]; resize(); dirty = true; },
    destroy: function() { dead = true; cancelAnimationFrame(raf); if (ro) ro.disconnect(); if (io) io.disconnect(); canvas.remove(); }
  };
};
  function init(){
    var els = document.querySelectorAll('[data-shader-bg]');
    for (var i = 0; i < els.length; i++) { if (!els[i].__shaderBG) els[i].__shaderBG = ShaderBG(els[i], CONFIG); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
} catch (error) {
  console.error('[ph-site] 16-shader-bg.js', error);
}

// 17-bg-fade.js
try {
/* BG FADE OUT: a background layer fades out while a trigger element scrolls up into view, so the section's own dark background takes over. Used in the problem section: the shader glow (.problem_shader-sticky) fades out as the cards come up, over the same scroll range as the cards stagger. Hooks: [data-bg-fade="layer"] and [data-bg-fade="trigger"] in the same section */
(function () {
  var config = {
    start: 'top bottom', // trigger top hits the bottom of the screen: layer fully visible
    end: 'top 60%'       // trigger top at 60% of the screen: layer gone
  };

  function init() {
    if (!window.gsap || !window.ScrollTrigger) return;
    gsap.registerPlugin(ScrollTrigger);

    document.querySelectorAll('[data-bg-fade="layer" i]').forEach(function (layer) {
      if (layer.dataset.bgFadeInit) return;
      var scope = layer.closest('section') || document;
      var trigger = scope.querySelector('[data-bg-fade="trigger" i]');
      if (!trigger) return;
      layer.dataset.bgFadeInit = 'true';

      gsap.fromTo(layer,
        { opacity: 1 },
        {
          opacity: 0,
          ease: 'none',
          scrollTrigger: {
            trigger: trigger,
            start: config.start,
            end: config.end,
            scrub: true,
            invalidateOnRefresh: true
          }
        }
      );
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
} catch (error) {
  console.error('[ph-site] 17-bg-fade.js', error);
}

// 18-hero-intro.js
try {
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
} catch (error) {
  console.error('[ph-site] 18-hero-intro.js', error);
}

// 19-how-skip.js
try {
/* HOW IT WORKS SKIP: the step list sticks to the top and "Skip this" to the bottom of the screen. As the two get close (the section coming into view, or a short screen) Skip this fades out with the scroll, so it is fully gone before it could touch the list, even when scrolling fast; it fades back in the same way. Opacity follows the distance each frame (no timed transition, so it can never lag behind). Hooks: [data-how="nav"] (the column), [data-how="list"] (step list), [data-how="skip"] (Skip this wrapper, gets data-state="hidden" | "visible" and an inline opacity). State CSS (visibility, pointer events) lives in the hidden embed at the top of the How it works section */
(function () {
  var config = {
    gap: 1, // rem: Skip this is fully gone at this distance from the list
    fade: 6 // rem: distance over which it fades from 1 to 0
  };

  function init() {
    var nav = document.querySelector('[data-how="nav"]');
    if (!nav) return;
    var list = nav.querySelector('[data-how="list"]');
    var skip = nav.querySelector('[data-how="skip"]');
    if (!list || !skip) return;

    var state = '';
    var opacity = -1;
    var ticking = false;

    function check() {
      ticking = false;
      var l = list.getBoundingClientRect();
      var s = skip.getBoundingClientRect();
      // Side menu hidden (tablet and mobile): nothing to do
      if (!s.height) return;
      var rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      var distance = s.top - l.bottom - config.gap * rem;
      var next = Math.max(0, Math.min(1, distance / (config.fade * rem)));
      next = Math.round(next * 100) / 100;
      if (next !== opacity) {
        opacity = next;
        skip.style.opacity = String(opacity);
      }
      var nextState = opacity === 0 ? 'hidden' : 'visible';
      if (nextState !== state) {
        state = nextState;
        skip.setAttribute('data-state', state);
      }
    }

    function request() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(check);
    }

    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request);
    if (window.lenis && typeof window.lenis.on === 'function') window.lenis.on('scroll', check);
    check();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
} catch (error) {
  console.error('[ph-site] 19-how-skip.js', error);
}

// 20-avatar-reveal.js
try {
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
} catch (error) {
  console.error('[ph-site] 20-avatar-reveal.js', error);
}

// 21-nav-theme.js
try {
/* NAV THEME: the sticky nav stays readable over every section. On every scroll frame it checks what sits behind the nav and sets data-nav-theme="dark" | "light" on the nav. The logo and the menu button also get their own check: over a white block inside a dark page (e.g. the article on a blog post, the letter on Approach) only the one that sits on the block turns dark. Where a section edge runs through the logo or the plus, a copy of it in the other colour ([data-nav-ghost], added by this script) is clipped to the part behind which the background differs, so the letters never disappear half way. Hooks: [data-nav="bar"] (nav root), [data-nav="logo"], [data-menu="toggle"], [data-nav-theme="dark"] on each dark section, [data-nav-theme="light"] on each white block inside a dark section or page. State CSS lives in Global Custom Code > Nav */
(function () {
  function init() {
    var nav = document.querySelector('[data-nav="bar" i]');
    if (!nav) return;

    function blocks(theme) {
      return Array.prototype.slice.call(document.querySelectorAll('[data-nav-theme="' + theme + '" i]'))
        .filter(function (el) { return !nav.contains(el); });
    }

    var darks = blocks('dark');
    var lights = blocks('light');
    var items = Array.prototype.slice.call(nav.querySelectorAll('[data-nav="logo" i], [data-menu="toggle" i]'));
    var ticking = false;

    function covers(el, x, y) {
      var r = el.getBoundingClientRect();
      return r.top <= y && r.bottom >= y && (x === null || (r.left <= x && r.right >= x));
    }

    // What sits behind a point: a white block, a dark section or the page itself
    function bgAt(x, y) {
      if (lights.some(function (el) { return covers(el, x, y); })) return 'light';
      if (darks.some(function (el) { return covers(el, x, y); })) return 'dark';
      return 'page';
    }

    // A copy of the item's content on top of it, in the colour of the other background
    var ghosts = items.map(function (item) {
      var ghost = document.createElement('span');
      ghost.setAttribute('data-nav-ghost', '');
      ghost.setAttribute('aria-hidden', 'true');
      Array.prototype.forEach.call(item.children, function (child) {
        var copy = child.cloneNode(true);
        Array.prototype.forEach.call(copy.querySelectorAll('[id]'), function (el) { el.removeAttribute('id'); });
        ghost.appendChild(copy);
      });
      item.appendChild(ghost);
      return ghost;
    });

    function split(item, ghost, itemBg) {
      var r = item.getBoundingClientRect();
      var x = r.left + r.width / 2;
      var top = bgAt(x, r.top + 0.5);
      var bottom = bgAt(x, r.bottom - 0.5);
      var show = 'none';
      var other = null;
      if (top !== itemBg && bottom !== itemBg) {
        show = 'all';
        other = top;
      } else if (top !== bottom) {
        // Find the section edge inside the item
        var low = r.top;
        var high = r.bottom;
        for (var i = 0; i < 12; i++) {
          var mid = (low + high) / 2;
          if (bgAt(x, mid) === top) low = mid;
          else high = mid;
        }
        var edge = (low + high) / 2 - r.top;
        if (top !== itemBg) {
          show = 'inset(0 0 ' + (r.height - edge).toFixed(2) + 'px 0)';
          other = top;
        } else {
          show = 'inset(' + edge.toFixed(2) + 'px 0 0 0)';
          other = bottom;
        }
      }
      if (show === 'none') {
        if (ghost.style.clipPath !== '') ghost.style.clipPath = '';
        return;
      }
      ghost.style.clipPath = show === 'all' ? 'none' : show;
      if (ghost.getAttribute('data-nav-ghost') !== other) ghost.setAttribute('data-nav-ghost', other);
    }

    // A light block that starts or ends sideways inside the item (e.g. the hero image of a case page behind the logo on a dark hero): the item stays white and its dark copy shows only over the light blocks
    function corner(item, ghost, r) {
      var hits = lights.map(function (el) { return el.getBoundingClientRect(); }).filter(function (l) {
        return l.left < r.right && l.right > r.left && l.top < r.bottom && l.bottom > r.top;
      });
      var sideways = hits.some(function (l) { return l.left > r.left + 0.5 || l.right < r.right - 0.5; });
      if (!sideways) return false;
      if (item.hasAttribute('data-nav-theme')) item.removeAttribute('data-nav-theme');
      ghost.style.clipPath = 'path("' + hits.map(function (l) {
        var x1 = (Math.max(l.left, r.left) - r.left).toFixed(2);
        var x2 = (Math.min(l.right, r.right) - r.left).toFixed(2);
        var y1 = (Math.max(l.top, r.top) - r.top).toFixed(2);
        var y2 = (Math.min(l.bottom, r.bottom) - r.top).toFixed(2);
        return 'M' + x1 + ' ' + y1 + 'H' + x2 + 'V' + y2 + 'H' + x1 + 'Z';
      }).join('') + '")';
      if (ghost.getAttribute('data-nav-ghost') !== 'light') ghost.setAttribute('data-nav-ghost', 'light');
      return true;
    }

    function check() {
      ticking = false;
      var bar = nav.getBoundingClientRect();
      var y = bar.top + bar.height / 2;
      var theme = darks.some(function (el) { return covers(el, null, y); }) ? 'dark' : 'light';
      if (nav.getAttribute('data-nav-theme') !== theme) nav.setAttribute('data-nav-theme', theme);

      items.forEach(function (item, index) {
        var r = item.getBoundingClientRect();
        if (theme === 'dark' && corner(item, ghosts[index], r)) return;
        if (lights.length) {
          var over = lights.some(function (el) { return covers(el, r.left + r.width / 2, y); });
          if (over && !item.hasAttribute('data-nav-theme')) item.setAttribute('data-nav-theme', 'light');
          if (!over && item.hasAttribute('data-nav-theme')) item.removeAttribute('data-nav-theme');
        }
        var itemBg = item.hasAttribute('data-nav-theme') ? 'light' : (theme === 'dark' ? 'dark' : 'page');
        split(item, ghosts[index], itemBg);
      });
    }

    function request() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(check);
    }

    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request);
    if (window.lenis && typeof window.lenis.on === 'function') window.lenis.on('scroll', check);
    check();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
} catch (error) {
  console.error('[ph-site] 21-nav-theme.js', error);
}

// 22-how-bar.js
try {
/* HOW IT WORKS BAR (tablet and mobile): a sticky bar at the bottom with the five steps. While scrolling the page, the step in view slides to the middle of the bar. The bar can also be swiped (CSS snaps each step to the middle); tapping a step scrolls to its card (ANCHOR OFFSET) and centers it in the bar. The active step gets data-how-active="true", the same hook the desktop step list uses for its dark colour (CSS in the How it works section embed). Hooks: [data-how="bar"] (the scroller, its links point to #step-n). Snap and edge fade CSS live in the hidden embed at the top of the How it works section */
(function () {
  var config = {
    pause: 1200, // ms after the visitor swipes or taps the bar before scrolling the page re-centers it again
    line: 0.5 // part of the viewport height where a step counts as "in view"
  };

  function init() {
    var bar = document.querySelector('[data-how="bar" i]');
    if (!bar) return;
    var links = Array.prototype.slice.call(bar.querySelectorAll('a[href^="#"]'));
    var steps = links.map(function (link) {
      try {
        return document.getElementById(decodeURIComponent(link.getAttribute('href').slice(1)));
      } catch (error) {
        return null;
      }
    });
    if (!links.length) return;

    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    var active = -1;
    var touchedAt = 0;
    var ticking = false;

    function center(index, instant) {
      var link = links[index];
      if (!link || !bar.offsetParent) return;
      var left = link.offsetLeft + link.offsetWidth / 2 - bar.clientWidth / 2;
      bar.scrollTo({ left: left, behavior: instant || reduce.matches ? 'auto' : 'smooth' });
    }

    function check() {
      ticking = false;
      if (!bar.offsetParent) return; // bar hidden on desktop
      var line = window.innerHeight * config.line;
      var next = 0;
      steps.forEach(function (step, index) {
        if (step && step.getBoundingClientRect().top <= line) next = index;
      });
      if (next === active) return;
      active = next;
      links.forEach(function (link, index) {
        link.setAttribute('data-state', index === active ? 'active' : 'idle');
        link.setAttribute('data-how-active', index === active ? 'true' : 'false');
      });
      if (Date.now() - touchedAt > config.pause) center(active);
    }

    function request() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(check);
    }

    ['pointerdown', 'touchstart', 'wheel'].forEach(function (type) {
      bar.addEventListener(type, function () { touchedAt = Date.now(); }, { passive: true });
    });
    links.forEach(function (link, index) {
      link.addEventListener('click', function () {
        touchedAt = 0;
        center(index);
      });
    });

    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', function () {
      if (active > -1) center(active, true);
      request();
    });
    if (window.lenis && typeof window.lenis.on === 'function') window.lenis.on('scroll', request);
    check();
    if (active > -1) center(active, true);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
} catch (error) {
  console.error('[ph-site] 22-how-bar.js', error);
}

// 23-cases-menu.js
try {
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
} catch (error) {
  console.error('[ph-site] 23-cases-menu.js', error);
}

// 24-scroll-hint.js
try {
/* SCROLL HINT: small scroll hints that turn into a progress bar. The script sets [data-state="visible" | "hidden"] on each hint and [data-progress="true"] once the visitor scrolls: the text fades out, the dotted line stays and fills from left to right. The hint disappears just before the problem cards come in. Fades are native opacity transitions, the state rules live in the homepage hidden embed "Scroll hints". Hooks:
   [data-scroll-hint="intro"]: "Start scrolling" (desktop), fades in a moment after the page has loaded, or at once when the visitor scrolls. Fills from the top of the page.
   [data-scroll-hint] (any other value): "Keep scrolling" (mobile), shown while its parent (the scroll track, e.g. the Problem sticky title wrap) is pinned on screen. Fills over that track.
   [data-scroll-hint-fill]: the line inside the hint that grows over the dotted line.
   [data-scroll-hint-until] (optional, a CSS selector on the hint): the track whose bottom edge ends the progress; default is the hint's parent. */
(function () {
  var config = {
    start: 0.7,  // track hint: show once the track's top passes this share of the viewport height (just as the hint reaches its spot at the bottom)
    end: 1.12,   // full and gone once the track's bottom comes within this many viewport heights (1 = the cards touch the bottom of the screen)
    delay: 2000, // intro hint: ms after the page has loaded before it fades in
    moved: 8,    // intro hint: px scrolled before the text makes way for the progress bar
    text: 0.12   // track hint: the text makes way once this share of the track is done
  };

  function init() {
    var hints = Array.prototype.slice.call(document.querySelectorAll('[data-scroll-hint]'));
    if (!hints.length) return;
    var ticking = false;
    var introReady = false;

    function set(hint, name, value) {
      if (hint.getAttribute(name) !== value) hint.setAttribute(name, value);
    }

    function findTrack(hint) {
      var selector = hint.getAttribute('data-scroll-hint-until');
      if (!selector) return hint.parentElement;
      try {
        return document.querySelector(selector) || hint.parentElement;
      } catch (error) {
        return hint.parentElement;
      }
    }

    function check() {
      ticking = false;
      var vh = window.innerHeight;
      var y = window.scrollY;
      hints.forEach(function (hint) {
        var intro = (hint.getAttribute('data-scroll-hint') || '').trim().toLowerCase() === 'intro';
        var track = findTrack(hint);
        if (!track) return;
        var rect = track.getBoundingClientRect();
        var from = intro ? 0 : rect.top + y - vh * config.start;
        var to = rect.bottom + y - vh * config.end;
        var progress = to > from ? Math.min(1, Math.max(0, (y - from) / (to - from))) : 1;
        var moving = intro ? y > config.moved : progress > config.text;
        var started = intro ? introReady || moving : y >= from;

        set(hint, 'data-state', started && progress < 1 ? 'visible' : 'hidden');
        set(hint, 'data-progress', moving ? 'true' : 'false');
        hint.querySelectorAll('[data-scroll-hint-fill]').forEach(function (fill) {
          fill.style.transform = 'scaleX(' + progress.toFixed(4) + ')';
        });
      });
    }

    function request() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(check);
    }

    function startIntro() {
      setTimeout(function () {
        introReady = true;
        request();
      }, config.delay);
    }

    if (document.readyState === 'complete') startIntro();
    else window.addEventListener('load', startIntro);

    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request);
    check();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
} catch (error) {
  console.error('[ph-site] 24-scroll-hint.js', error);
}

// 25-how-visuals.js
try {
/* HOW IT WORKS VISUALS: each step visual plays once when it scrolls into view (a bit later on mobile). The floating cards rise in one after the other, then the details move (score rings draw to their value while the score counts up, bars fill from the left, checks tick one by one while their lines brighten), small tags and dots pop in last, and the cursor glides in from the side it sits on. Hooks: [data-how-visual] on the visual root (one per step), [data-how-anim] inside it: "card" | "arc" | "score" | "bar" | "check" | "item" | "pop" | "cursor". An arc is an SVG circle with pathLength="100" and stroke-dasharray="100"; its stroke-dashoffset in the markup is the end state (0 = full ring, 2 = 98). A score's text is its end number. Bars grow from the left: transform-origin is set on the .how-visual_bar-fill class. Visuals inside [data-scroll-steps="wrap"] are left alone here: 31-scroll-steps.js plays those through window.phHowVisuals (build and reset). Without GSAP or with reduced motion everything shows as is */
(function () {
  var config = {
    start: 'top 75%',
    startMobile: 'top 60%', // below 768px (mobile landscape and portrait) the visual plays a bit later
    mobile: 767,
    card: { yPercent: 12, scale: 0.96, duration: 0.7, stagger: 0.45, at: 0.15, ease: 'power3.out' },
    arc: { duration: 1.4, stagger: 0.12, at: 0.55, ease: 'power2.inOut' },
    bar: { duration: 0.9, stagger: 0.12, at: 0.65, ease: 'power3.out' },
    check: { scale: 0.4, duration: 0.45, stagger: 0.18, at: 0.7, ease: 'back.out(2)' },
    item: { opacity: 0.35, duration: 0.45, stagger: 0.18, at: 0.7, ease: 'power1.out' },
    pop: { scale: 0.6, duration: 0.5, stagger: 0.1, overlap: 0.2, ease: 'back.out(2)' },
    cursor: { xPercent: 60, yPercent: 90, duration: 1.1, at: 0.4, ease: 'power3.inOut' }
  };

  function all(root, name) {
    return Array.prototype.slice.call(root.querySelectorAll('[data-how-anim="' + name + '" i]'));
  }

  // Keeps the end value from the markup, so a visual can play more than once
  function remember(el, key, value) {
    if (el.dataset[key] === undefined) el.dataset[key] = value === null ? '' : value;
    return el.dataset[key];
  }

  // The cursor comes in from the right when it sits on the right half of the visual, otherwise from the left
  function cursorSide(root, cursor) {
    var r = root.getBoundingClientRect();
    var c = cursor.getBoundingClientRect();
    if (!r.width) return 1;
    return c.left - r.left > r.width / 2 ? 1 : -1;
  }

  // paused: true returns the timeline at its start position without a ScrollTrigger, so another script can play it
  function build(root, paused) {
    var cards = all(root, 'card');
    var arcs = all(root, 'arc');
    var scores = all(root, 'score');
    var bars = all(root, 'bar');
    var checks = all(root, 'check');
    var items = all(root, 'item');
    var pops = all(root, 'pop');
    var cursors = all(root, 'cursor');

    var tl = gsap.timeline(paused ? { paused: true } : {
      scrollTrigger: {
        trigger: root,
        start: function () { return window.innerWidth <= config.mobile ? config.startMobile : config.start; },
        toggleActions: 'play none none none'
      }
    });

    if (cards.length) {
      tl.fromTo(cards,
        { opacity: 0, yPercent: config.card.yPercent, scale: config.card.scale },
        { opacity: 1, yPercent: 0, scale: 1, duration: config.card.duration, stagger: config.card.stagger, ease: config.card.ease, clearProps: 'transform,opacity' },
        config.card.at);
    }
    arcs.forEach(function (arc, i) {
      var end = parseFloat(remember(arc, 'howEnd', arc.getAttribute('stroke-dashoffset')));
      if (isNaN(end)) end = 0;
      tl.fromTo(arc,
        { attr: { 'stroke-dashoffset': 100 } },
        { attr: { 'stroke-dashoffset': end }, duration: config.arc.duration, ease: config.arc.ease },
        config.arc.at + i * config.arc.stagger);
    });
    scores.forEach(function (score, i) {
      var target = parseInt(remember(score, 'howEnd', score.textContent), 10);
      if (isNaN(target)) return;
      var counter = { value: 0 };
      score.textContent = '0';
      tl.to(counter, {
        value: target,
        duration: config.arc.duration,
        ease: config.arc.ease,
        onUpdate: function () { score.textContent = String(Math.round(counter.value)); },
        onComplete: function () { score.textContent = String(target); }
      }, config.arc.at + i * config.arc.stagger);
    });
    if (bars.length) {
      tl.fromTo(bars,
        { scaleX: 0 },
        { scaleX: 1, duration: config.bar.duration, stagger: config.bar.stagger, ease: config.bar.ease, clearProps: 'transform' },
        config.bar.at);
    }
    if (checks.length) {
      tl.fromTo(checks,
        { opacity: 0, scale: config.check.scale },
        { opacity: 1, scale: 1, duration: config.check.duration, stagger: config.check.stagger, ease: config.check.ease, clearProps: 'transform,opacity' },
        config.check.at);
    }
    if (items.length) {
      tl.fromTo(items,
        { opacity: config.item.opacity },
        { opacity: 1, duration: config.item.duration, stagger: config.item.stagger, ease: config.item.ease, clearProps: 'opacity' },
        config.item.at);
    }
    cursors.forEach(function (cursor) {
      var side = cursorSide(root, cursor);
      tl.fromTo(cursor,
        { opacity: 0, xPercent: config.cursor.xPercent * side, yPercent: config.cursor.yPercent },
        { opacity: 1, xPercent: 0, yPercent: 0, duration: config.cursor.duration, ease: config.cursor.ease, clearProps: 'transform,opacity' },
        config.cursor.at);
    });
    if (pops.length) {
      tl.fromTo(pops,
        { opacity: 0, scale: config.pop.scale },
        { opacity: 1, scale: 1, duration: config.pop.duration, stagger: config.pop.stagger, ease: config.pop.ease, clearProps: 'transform,opacity' },
        '>-' + config.pop.overlap);
    }
    return tl;
  }

  // Stops a timeline and puts every animated part back in its end state (what the markup shows)
  function reset(root, tl) {
    if (tl) {
      if (tl.scrollTrigger) tl.scrollTrigger.kill();
      tl.kill();
    }
    ['card', 'bar', 'check', 'item', 'pop', 'cursor'].forEach(function (name) {
      var parts = all(root, name);
      if (parts.length) gsap.set(parts, { clearProps: 'transform,opacity' });
    });
    all(root, 'arc').forEach(function (arc) {
      if (arc.dataset.howEnd) arc.setAttribute('stroke-dashoffset', arc.dataset.howEnd);
    });
    all(root, 'score').forEach(function (score) {
      if (score.dataset.howEnd) score.textContent = score.dataset.howEnd;
    });
  }

  window.phHowVisuals = { build: build, reset: reset };

  function init() {
    if (!window.gsap || !window.ScrollTrigger) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    gsap.registerPlugin(ScrollTrigger);
    gsap.utils.toArray('[data-how-visual]').forEach(function (root) {
      if (root.closest('[data-scroll-steps="wrap" i]')) return;
      build(root);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
} catch (error) {
  console.error('[ph-site] 25-how-visuals.js', error);
}

// 26-testimonial-slider.js
try {
/* TESTIMONIAL SLIDER: the testimonial card on the Book a call page switches between its slides on its own. The card and its background stay, only the content crossfades (CSS on .book_slide, the .is-active combo shows one slide). A ring in the bottom right corner fills while a slide is up, then the next one shows; hovering the card pauses the ring and the autoplay, leaving continues. Hooks: [data-testimonials="progress"] (the ring's progress circle, inside the card); slides are the .book_slide elements in the same card. Without the script the first slide stays visible */
(function () {
  var config = {
    duration: 3,  // seconds each testimonial stays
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
} catch (error) {
  console.error('[ph-site] 26-testimonial-slider.js', error);
}

// 27-article-fade.js
try {
/* ARTICLE FADE (blog template): the hero items that have no animation of their own (back link, meta row, author) and the sidebar items (contents, Ask AI, TL;DR) fade in, one by one. The hero title has its own blur reveal (text split) and the article card its own slide (article reveal), so they are not touched here. Hooks: [data-article-fade="hero|side"] on each item. Side items only fade on desktop; tablet and down they join the article reveal as part of the white card. Hide-before-load CSS lives in Global Custom Code > Basics */
(function () {
  var config = {
    hero: { delay: 0.1, duration: 0.9, stagger: 0.12 },
    side: { delay: 0.6, duration: 0.9, stagger: 0.12 },
    wait: 1000
  };

  function visible(el) {
    return getComputedStyle(el).display !== 'none';
  }

  function show(items) {
    items.forEach(function (el) {
      el.style.visibility = 'visible';
    });
  }

  // Lazy images (the author avatar) must be decoded before the fade starts, so they never pop in afterwards
  function imagesReady(items) {
    var pending = [];
    items.forEach(function (el) {
      Array.prototype.forEach.call(el.querySelectorAll('img'), function (img) {
        if (img.loading === 'lazy') img.loading = 'eager';
        if (img.complete && img.naturalWidth) return;
        pending.push(
          new Promise(function (resolve) {
            img.addEventListener('load', resolve, { once: true });
            img.addEventListener('error', resolve, { once: true });
          })
        );
      });
    });
    if (!pending.length) return Promise.resolve();
    return Promise.race([
      Promise.all(pending),
      new Promise(function (resolve) {
        setTimeout(resolve, config.wait);
      })
    ]);
  }

  function reveal(group, items) {
    var settings = config[group];
    // A CSS opacity transition on an item (e.g. the back link hover) would fight the tween, so it is off while fading
    items.forEach(function (el) {
      el.style.transition = 'none';
    });
    var tl = gsap.timeline({
      paused: true,
      onComplete: function () {
        items.forEach(function (el) {
          el.style.removeProperty('transition');
        });
      }
    });
    tl.set(items, { visibility: 'visible' }).from(items, {
      opacity: 0,
      duration: settings.duration,
      stagger: settings.stagger,
      ease: 'power2.out',
      clearProps: 'opacity'
    });

    var inView = items[0].getBoundingClientRect().top < window.innerHeight;
    if (inView || !window.ScrollTrigger) {
      gsap.delayedCall(settings.delay, function () {
        tl.play();
      });
    } else {
      gsap.registerPlugin(ScrollTrigger);
      ScrollTrigger.create({
        trigger: items[0],
        start: 'top 90%',
        once: true,
        onEnter: function () {
          tl.play();
        }
      });
    }
  }

  function init() {
    var all = Array.prototype.slice.call(document.querySelectorAll('[data-article-fade]'));
    if (!all.length || document.documentElement.dataset.articleFadeInit) return;
    document.documentElement.dataset.articleFadeInit = 'true';

    var stacked = window.matchMedia('(max-width: 991px)').matches;
    var groups = { hero: [], side: [] };
    all.forEach(function (el) {
      var group = (el.getAttribute('data-article-fade') || '').trim().toLowerCase();
      if (!groups[group] || !visible(el)) return;
      // Tablet and down the sidebar is part of the article card, which has its own reveal
      if (group === 'side' && stacked) return;
      groups[group].push(el);
    });

    var items = groups.hero.concat(groups.side);

    // No GSAP or reduced motion: never leave anything hidden
    if (!window.gsap || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      show(all);
      return;
    }

    imagesReady(items).then(function () {
      ['hero', 'side'].forEach(function (group) {
        if (groups[group].length) reveal(group, groups[group]);
      });
    });
  }

  function start() {
    var fonts = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    fonts.then(init);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
} catch (error) {
  console.error('[ph-site] 27-article-fade.js', error);
}

// 28-text-scrub.js
try {
/* TEXT SCRUB: paragraph starts greyed out and fills in letter by letter, tied to the scroll position. Hooks: [data-text-scrub] (any value except "false", "no", "0" or "none"). Optional: [data-text-scrub-start] (ScrollTrigger start, default "top 85%"), [data-text-scrub-end] (default "bottom 55%"), and [data-text-scrub-start-mobile] / [data-text-scrub-end-mobile] to override them up to 767px wide. Used on the Approach page opening and closing paragraphs. Skipped with prefers-reduced-motion or without GSAP, ScrollTrigger and SplitText (text then stays fully visible) */
(function () {
  var config = {
    fromOpacity: 0.2,
    start: 'top 85%',
    end: 'bottom 55%',
    mobile: '(max-width: 767px)'
  };

  function isOff(value) {
    return ['false', 'no', '0', 'none'].indexOf((value || '').trim().toLowerCase()) !== -1;
  }

  function attr(el, name, fallback) {
    var value = (el.getAttribute(name) || '').trim();
    return value || fallback;
  }

  // Mobile value first (when set), then the general value, then the default. Functions, so ScrollTrigger reads them again on resize
  function position(el, name, fallback) {
    return function () {
      var general = attr(el, name, fallback);
      return window.matchMedia(config.mobile).matches ? attr(el, name + '-mobile', general) : general;
    };
  }

  function init() {
    var targets = Array.prototype.filter.call(document.querySelectorAll('[data-text-scrub]'), function (el) {
      return !isOff(el.getAttribute('data-text-scrub'));
    });
    if (!targets.length) return;

    if (!window.gsap || !window.ScrollTrigger || !window.SplitText) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    gsap.registerPlugin(SplitText, ScrollTrigger);

    targets.forEach(function (el) {
      if (el.dataset.textScrubInit) return;
      el.dataset.textScrubInit = 'true';

      SplitText.create(el, {
        type: 'words, chars',
        autoSplit: true,
        wordsClass: 'word',
        charsClass: 'letter',
        onSplit: function (instance) {
          return gsap.fromTo(instance.chars,
            { opacity: config.fromOpacity },
            {
              opacity: 1,
              ease: 'none',
              stagger: 0.1,
              scrollTrigger: {
                trigger: el,
                start: position(el, 'data-text-scrub-start', config.start),
                end: position(el, 'data-text-scrub-end', config.end),
                scrub: true
              }
            }
          );
        }
      });
    });
  }

  function start() {
    var fonts = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    fonts.then(init);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
} catch (error) {
  console.error('[ph-site] 28-text-scrub.js', error);
}

// 29-letter-reveal.js
try {
/* LETTER REVEAL (Approach page): the white letter card slides up from the bottom, then the items inside fade in. Items in view at load fade in one by one right after the card; every item further down fades in on its own when its top reaches 80% of the viewport. Hooks: [data-letter-reveal="card"] on the card, [data-letter-reveal="item"] on each item (also on the Manifesto item component root). Hide-before-load CSS lives in Global Custom Code > Basics */
(function () {
  var config = {
    start: 0.5,
    card: { y: '8rem', duration: 1.1 },
    item: { y: '1.5rem', duration: 0.8, stagger: 0.12, overlap: 0.5 },
    trigger: 'top 80%'
  };

  function show(els) {
    els.forEach(function (el) {
      el.style.visibility = 'visible';
    });
  }

  function init() {
    var card = document.querySelector('[data-letter-reveal="card" i]');
    if (!card || card.dataset.letterRevealInit) return;
    card.dataset.letterRevealInit = 'true';

    var items = Array.prototype.slice.call(card.querySelectorAll('[data-letter-reveal="item" i]')).filter(function (el) {
      return getComputedStyle(el).display !== 'none';
    });

    // No GSAP or reduced motion: never leave anything hidden
    if (!window.gsap || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      show([card].concat(items));
      return;
    }

    var hasST = !!window.ScrollTrigger;
    if (hasST) gsap.registerPlugin(ScrollTrigger);

    // Split before anything moves: items in view at load join the card timeline, the rest wait for their own trigger
    var fold = window.innerHeight * 0.8;
    var first = [];
    var later = [];
    items.forEach(function (el) {
      if (!hasST || el.getBoundingClientRect().top < fold) {
        first.push(el);
      } else {
        later.push(el);
      }
    });

    // The card moves while it slides in, so the item triggers are measured again once it has landed
    var tl = gsap.timeline({
      paused: true,
      defaults: { ease: 'power3.out' },
      onComplete: function () {
        if (hasST) ScrollTrigger.refresh();
      }
    });
    tl.set(card, { visibility: 'visible' }).from(card, {
      y: config.card.y,
      opacity: 0,
      duration: config.card.duration,
      clearProps: 'transform,opacity'
    });
    if (first.length) {
      tl.set(first, { visibility: 'visible' }, '-=' + config.item.overlap).from(first, {
        y: config.item.y,
        opacity: 0,
        duration: config.item.duration,
        stagger: config.item.stagger,
        clearProps: 'transform,opacity'
      }, '<');
    }

    var cardInView = card.getBoundingClientRect().top < window.innerHeight;
    if (cardInView || !hasST) {
      gsap.delayedCall(config.start, function () {
        tl.play();
      });
    } else {
      ScrollTrigger.create({
        trigger: card,
        start: 'top 90%',
        once: true,
        onEnter: function () {
          tl.play();
        }
      });
    }

    later.forEach(function (el) {
      gsap.set(el, { visibility: 'visible', opacity: 0, y: config.item.y });
      ScrollTrigger.create({
        trigger: el,
        start: config.trigger,
        once: true,
        onEnter: function () {
          gsap.to(el, {
            opacity: 1,
            y: 0,
            duration: config.item.duration,
            ease: 'power3.out',
            clearProps: 'transform,opacity'
          });
        }
      });
    });
  }

  function start() {
    var fonts = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    fonts.then(init);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
} catch (error) {
  console.error('[ph-site] 29-letter-reveal.js', error);
}

// 30-spokes.js
try {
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
} catch (error) {
  console.error('[ph-site] 30-spokes.js', error);
}

// 31-scroll-steps.js
try {
/* SCROLL STEPS: text steps on the left scroll past while the visual on the right stays in view. The visuals lie on top of each other; when a step comes into view the current visual crossfades to that step's visual, and once it is in, its How it works animation plays (the same one as on the homepage, from 25-how-visuals.js). It plays again every time a step becomes active, also when scrolling back up. Below 768px every visual sits above its own text and plays once when it scrolls into view, like the homepage. With reduced motion the visuals switch without a fade and without animation. On desktop the step texts fade too: the active one is at 100% opacity, the others at 30%. Hooks: [data-scroll-steps="wrap"] (the section part), "step" (one per step), "content" (its text) and "visual" (the box that fades). Start state (only the first visual shows) lives in the hidden embed inside the wrap */
(function () {
  var config = {
    desktop: '(min-width: 768px)',
    mobile: '(max-width: 767px)',
    line: 'top 60%', // a step becomes active when the top of its text passes this line
    first: 'top 75%', // the first visual plays when the section reaches this point
    fade: 0.6,
    dim: 0.3, // opacity of the step texts that are not active (desktop)
    fadeOutDelay: 0.15, // the old visual leaves a bit later, so the background never shines through
    playDelay: 0.35 // the animation starts when the new visual is mostly in
  };

  function part(root, name) {
    return root.querySelector('[data-scroll-steps="' + name + '" i]');
  }

  function setup(wrap) {
    var steps = Array.prototype.slice.call(wrap.querySelectorAll('[data-scroll-steps="step" i]'))
      .map(function (step) {
        return {
          content: part(step, 'content') || step,
          visual: part(step, 'visual'),
          root: step.querySelector('[data-how-visual]'),
          tl: null
        };
      })
      .filter(function (step) { return step.visual; });
    if (!steps.length) return;

    var visuals = window.phHowVisuals;
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var animate = !!visuals && !reduce;
    var media = gsap.matchMedia();

    function clear(step) {
      if (visuals && step.root) visuals.reset(step.root, step.tl);
      step.tl = null;
    }

    media.add(config.desktop, function () {
      var active = 0;
      var seen = false;
      var call = null;
      var triggers = [];

      // Parts go to their start position before the visual fades in, so the end state never flashes
      function prepare(step) {
        if (!animate || !step.root) return;
        clear(step);
        step.tl = visuals.build(step.root, true);
      }

      function play(step, delay) {
        if (call) call.kill();
        call = null;
        if (!step.tl) return;
        call = gsap.delayedCall(delay, function () { if (step.tl) step.tl.play(); });
      }

      function show(index) {
        if (index === active || !steps[index]) return;
        active = index;
        prepare(steps[index]);
        steps.forEach(function (step, i) {
          var on = i === index;
          gsap.to(step.content, {
            opacity: on ? 1 : config.dim,
            duration: reduce ? 0 : config.fade,
            ease: 'power1.inOut',
            overwrite: true
          });
          gsap.to(step.visual, {
            autoAlpha: on ? 1 : 0,
            duration: reduce ? 0 : config.fade,
            delay: on || reduce ? 0 : config.fadeOutDelay,
            ease: 'power1.inOut',
            overwrite: true
          });
        });
        seen = true;
        play(steps[index], config.playDelay);
      }

      steps.forEach(function (step, i) {
        gsap.set(step.visual, { autoAlpha: i === 0 ? 1 : 0 });
        gsap.set(step.content, { opacity: i === 0 ? 1 : config.dim });
      });
      prepare(steps[0]);

      triggers.push(ScrollTrigger.create({
        trigger: wrap,
        start: config.first,
        once: true,
        onEnter: function () {
          if (seen) return;
          seen = true;
          play(steps[0], 0);
        }
      }));
      steps.forEach(function (step, i) {
        if (i === 0) return;
        triggers.push(ScrollTrigger.create({
          trigger: step.content,
          start: config.line,
          end: 'max',
          onEnter: function () { show(i); },
          onLeaveBack: function () { show(i - 1); }
        }));
      });

      return function () {
        if (call) call.kill();
        triggers.forEach(function (trigger) { trigger.kill(); });
        steps.forEach(function (step) {
          clear(step);
          gsap.killTweensOf([step.visual, step.content]);
          gsap.set(step.visual, { clearProps: 'opacity,visibility' });
          gsap.set(step.content, { clearProps: 'opacity' });
        });
      };
    });

    media.add(config.mobile, function () {
      if (animate) {
        steps.forEach(function (step) {
          if (step.root) step.tl = visuals.build(step.root);
        });
      }
      return function () { steps.forEach(clear); };
    });
  }

  function init() {
    if (!window.gsap || !window.ScrollTrigger) return;
    gsap.registerPlugin(ScrollTrigger);
    document.querySelectorAll('[data-scroll-steps="wrap" i]').forEach(function (wrap) {
      if (wrap.dataset.scrollStepsInit) return;
      wrap.dataset.scrollStepsInit = 'true';
      setup(wrap);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
} catch (error) {
  console.error('[ph-site] 31-scroll-steps.js', error);
}

// 32-nav-menu.js
try {
/* NAV MENU: a white tile appears around the plus and grows out of it into the menu panel while the plus turns into a cross (timing and curve after Osmo's Scaling Hamburger Navigation). The content is already in place and doesn't scale: the tile uncovers it and the items slide up one by one. Solutions and Resources open a submenu: their plus rolls to the right edge, turns into a cross on the way, and the pages slide up below it. Closes on the cross, Escape, a click outside the panel or a click on a link. Hooks, all inside [data-nav="bar"]: [data-menu="toggle"] (the plus button), [data-menu="wrap"] (as large as the open panel) with [data-menu="bg"] (the white tile: colour, radius and shadow are native) and [data-menu="panel"] (the content) on top of each other, [data-menu="spot"] (empty box in the panel header where the cross ends up), [data-menu="list"] and [data-menu="footer"] (their top padding shrinks a little while a submenu is open), [data-menu="reveal"] (each line that slides up, inside a clipping mask), [data-menu="line"], [data-menu="sub-toggle"] with aria-controls pointing to a [data-menu="sub"], [data-menu="plus"] inside the sub-toggle, [data-menu="sub-reveal"] (each submenu line). Closed states live in Global Custom Code > Nav. Speeds and curve are in the config below (approved by Patrick, 17 Dec 2026). Without GSAP or with reduced motion it opens and closes at once */
(function () {
  var config = {
    open: 0.7,          // seconds for the tile to grow into the panel
    close: 0.7,
    ease: bezier(0.5, 0.5, 0, 1), // quick start, long soft landing
    first: 0.2,         // seconds after the click before the first item slides up
    items: 0.8,         // seconds per item sliding up
    stagger: 0.07,      // seconds between items
    pad: 0.4,           // room between the plus and the edge of the tile it starts from, as a share of the button size
    fade: 0.15,         // seconds for the tile to appear around the plus
    turn: 135,          // degrees the nav plus turns into a cross
    roll: 0.8,          // seconds for a submenu plus to roll to the right
    rolls: 1,           // full turns while rolling, before the last 45 degrees
    tighten: { list: 0.72, footer: 0.53 } // share of the top padding left while a submenu is open
  };

  /* A CSS cubic-bezier as a GSAP easing function */
  function bezier(x1, y1, x2, y2) {
    function at(t, a, b) {
      return 3 * a * t * (1 - t) * (1 - t) + 3 * b * t * t * (1 - t) + t * t * t;
    }
    return function (x) {
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      var low = 0;
      var high = 1;
      var t = x;
      for (var i = 0; i < 24; i++) {
        if (at(t, x1, x2) < x) low = t;
        else high = t;
        t = (low + high) / 2;
      }
      return at(t, y1, y2);
    };
  }

  function all(root, name) {
    return Array.prototype.slice.call(root.querySelectorAll('[data-menu="' + name + '" i]'));
  }

  function init() {
    var nav = document.querySelector('[data-nav="bar" i]');
    if (!nav || nav.dataset.menuReady) return;
    var toggle = all(nav, 'toggle')[0];
    var panel = all(nav, 'panel')[0];
    if (!toggle || !panel || !all(nav, 'wrap')[0] || !all(nav, 'bg')[0]) return;
    nav.dataset.menuReady = 'true';

    var wrap = all(nav, 'wrap')[0];
    var bg = all(nav, 'bg')[0];
    var overlay = all(nav, 'overlay')[0];
    var spot = all(panel, 'spot')[0];
    var reveals = all(panel, 'reveal');
    var line = all(panel, 'line')[0];
    var footer = all(panel, 'footer')[0];
    var list = all(panel, 'list')[0];
    var icon = toggle.querySelector('svg');
    var gsap = window.gsap;
    var still = window.matchMedia('(prefers-reduced-motion: reduce)');
    var isOpen = false;
    var timeline = null;
    // grow: 0 = tile around the plus, 1 = full panel. show: opacity of the tile
    var state = { grow: 0, show: 0 };
    var radius = '0px';
    var shown = false;

    var subs = all(panel, 'sub-toggle').map(function (button) {
      var target = document.getElementById(button.getAttribute('aria-controls'));
      return target ? { button: button, target: target, plus: all(button, 'plus')[0], lines: all(target, 'sub-reveal'), open: false } : null;
    }).filter(Boolean);

    function time(seconds) {
      return still.matches ? 0 : seconds;
    }

    /* Submenus */
    function rollDistance(sub) {
      // The cross ends up right below the middle of the cross in the panel header. Centre points, so rotation doesn't matter
      var row = sub.plus.parentElement.getBoundingClientRect();
      var plus = sub.plus.getBoundingClientRect();
      var centre = (plus.left + plus.right) / 2 - gsap.getProperty(sub.plus, 'x');
      return row.right - (spot ? spot.offsetWidth : plus.width) / 2 - centre;
    }

    function tighten(on) {
      if (!gsap) return;
      [[list, config.tighten.list], [footer, config.tighten.footer]].forEach(function (pair) {
        var el = pair[0];
        if (!el) return;
        var inline = el.style.paddingTop;
        el.style.paddingTop = '';
        var full = parseFloat(window.getComputedStyle(el).paddingTop) || 0;
        el.style.paddingTop = inline;
        gsap.to(el, {
          paddingTop: on ? full * pair[1] : full,
          duration: time(config.roll), ease: config.ease, overwrite: 'auto',
          onComplete: function () { if (!on) el.style.paddingTop = ''; }
        });
      });
    }

    function setSub(sub, on, instant) {
      if (sub.open === on) return;
      sub.open = on;
      sub.button.setAttribute('aria-expanded', on ? 'true' : 'false');
      if (!gsap) {
        sub.target.setAttribute('data-state', on ? 'open' : 'closed');
        return;
      }
      var duration = instant ? 0 : time(config.roll);
      gsap.killTweensOf([sub.target, sub.plus].concat(sub.lines));
      if (on) {
        if (!sub.target.style.height) gsap.set(sub.target, { height: 0 });
        sub.target.setAttribute('data-state', 'open');
        gsap.to(sub.target, { height: 'auto', duration: duration, ease: config.ease });
        gsap.fromTo(sub.lines, { yPercent: 130 }, {
          yPercent: 0, duration: time(config.items), ease: 'power3.out', stagger: time(config.stagger), delay: duration * 0.45
        });
      } else {
        gsap.to(sub.target, {
          height: 0, duration: duration, ease: config.ease,
          onComplete: function () {
            sub.target.setAttribute('data-state', 'closed');
            sub.target.style.height = '';
          }
        });
      }
      if (sub.plus) {
        gsap.to(sub.plus, {
          x: on ? rollDistance(sub) : 0,
          rotation: on ? config.rolls * 360 + 45 : 0,
          duration: duration, ease: config.ease
        });
      }
    }

    function toggleSub(sub) {
      var on = !sub.open;
      subs.forEach(function (other) { if (other !== sub) setSub(other, false); });
      setSub(sub, on);
      tighten(on);
    }

    function resetSubs() {
      subs.forEach(function (sub) { setSub(sub, false, true); });
      [list, footer].forEach(function (el) {
        if (!el) return;
        if (gsap) gsap.killTweensOf(el, 'paddingTop');
        el.style.paddingTop = '';
      });
    }

    /* Panel */
    // Where the button is without its current move, so it is right at every screen size
    function buttonHome() {
      var box = toggle.getBoundingClientRect();
      var x = gsap.getProperty(toggle, 'x');
      var y = gsap.getProperty(toggle, 'y');
      return { left: box.left - x, right: box.right - x, top: box.top - y, bottom: box.bottom - y, width: box.width };
    }

    function buttonOffset() {
      var home = buttonHome();
      var target = spot.getBoundingClientRect();
      return {
        x: (target.left + target.right - home.left - home.right) / 2,
        y: (target.top + target.bottom - home.top - home.bottom) / 2
      };
    }

    // The tile lies between a square around the plus and the full panel; the content is clipped to exactly the same shape
    function draw() {
      var full = wrap.getBoundingClientRect();
      var home = buttonHome();
      var pad = home.width * config.pad;
      var left = 1 - state.grow;
      var inset = [
        (home.top - pad - full.top) * left,
        (full.right - home.right - pad) * left,
        (full.bottom - home.bottom - pad) * left,
        (home.left - pad - full.left) * left
      ].map(function (value) { return value.toFixed(2) + 'px'; });
      bg.style.top = inset[0];
      bg.style.right = inset[1];
      bg.style.bottom = inset[2];
      bg.style.left = inset[3];
      bg.style.opacity = state.show;
      panel.style.clipPath = 'inset(' + inset.join(' ') + ' round ' + radius + ')';
      toggle.setAttribute('data-state', state.show > 0.5 ? 'open' : 'closed');
    }

    // Fully open: back to the native styles, so the tile follows when a submenu changes the height
    function settle() {
      ['top', 'right', 'bottom', 'left'].forEach(function (side) { bg.style[side] = ''; });
      panel.style.clipPath = '';
    }

    function fadeOverlay(seconds) {
      // The page darkens in step with the panel
      if (overlay) overlay.style.transitionDuration = seconds + 's';
    }

    function open() {
      if (isOpen) return;
      isOpen = true;
      fadeOverlay(config.open);
      toggle.setAttribute('aria-expanded', 'true');
      panel.setAttribute('data-state', 'open');
      bg.setAttribute('data-state', 'open');
      if (!gsap) {
        toggle.setAttribute('data-state', 'open');
        return;
      }
      if (timeline) timeline.kill();
      if (!shown) {
        shown = true;
        radius = window.getComputedStyle(panel).borderTopLeftRadius || '0px';
        panel.scrollTop = 0;
        gsap.set(reveals, { yPercent: 130 });
        if (line) gsap.set(line, { scaleX: 0 });
        if (footer) gsap.set(footer, { autoAlpha: 0, y: 24 });
        panel.style.opacity = '';
        state.grow = 0;
        state.show = 0;
        draw();
      }
      var to = spot ? buttonOffset() : { x: 0, y: 0 };
      timeline = gsap.timeline();
      timeline.to(state, { show: 1, duration: time(config.fade), ease: 'none' }, 0);
      timeline.to(state, { grow: 1, duration: time(config.open), ease: config.ease, onUpdate: draw, onComplete: settle }, 0);
      timeline.to(panel, { opacity: 1, duration: time(config.fade) }, 0);
      timeline.to(toggle, { x: to.x, y: to.y, duration: time(config.open), ease: config.ease }, 0);
      timeline.to(icon, { rotation: config.turn, duration: time(config.open), ease: config.ease }, 0);
      timeline.to(reveals, { yPercent: 0, duration: time(config.items), ease: 'power3.out', stagger: time(config.stagger) }, time(config.first));
      if (line) timeline.to(line, { scaleX: 1, duration: time(config.items), ease: 'power3.out' }, time(config.first + reveals.length * config.stagger));
      if (footer) timeline.to(footer, { autoAlpha: 1, y: 0, duration: time(config.items), ease: 'power3.out' }, time(config.first + (reveals.length + 1) * config.stagger));
    }

    function closed() {
      toggle.setAttribute('data-state', 'closed');
      panel.setAttribute('data-state', 'closed');
      bg.setAttribute('data-state', 'closed');
      settle();
      panel.style.opacity = '';
      bg.style.opacity = '';
      shown = false;
      resetSubs();
    }

    function close() {
      if (!isOpen) return;
      isOpen = false;
      fadeOverlay(config.close);
      toggle.setAttribute('aria-expanded', 'false');
      if (!gsap) {
        closed();
        return;
      }
      if (timeline) timeline.kill();
      timeline = gsap.timeline({ onComplete: closed });
      timeline.to(panel, { opacity: 0, duration: time(config.close * 0.5), ease: 'power1.out' }, 0);
      timeline.to(state, { grow: 0, duration: time(config.close), ease: config.ease, onUpdate: draw }, 0);
      // The tile is back around the plus and fades out there
      timeline.to(state, { show: 0, duration: time(config.fade), ease: 'none', onUpdate: draw }, time(config.close - config.fade * 0.5));
      timeline.to([toggle], { x: 0, y: 0, duration: time(config.close), ease: config.ease }, 0);
      timeline.to(icon, { rotation: 0, duration: time(config.close), ease: config.ease }, 0);
    }

    if (gsap) gsap.set(icon, { transformOrigin: '50% 50%' });

    toggle.addEventListener('click', function () {
      if (isOpen) close();
      else open();
    });

    subs.forEach(function (sub) {
      sub.button.addEventListener('click', function () { toggleSub(sub); });
    });

    panel.addEventListener('click', function (event) {
      var link = event.target.closest ? event.target.closest('a') : null;
      if (!link) return;
      // Pages that don't exist yet have an empty link
      if ((link.getAttribute('href') || '#') === '#') {
        event.preventDefault();
        return;
      }
      close();
    });

    document.addEventListener('keydown', function (event) {
      if (event.key !== 'Escape' || !isOpen) return;
      close();
      toggle.focus();
    });

    document.addEventListener('pointerdown', function (event) {
      if (!isOpen || panel.contains(event.target) || toggle.contains(event.target)) return;
      close();
    });

    window.addEventListener('resize', function () {
      if (!isOpen || !gsap || (timeline && timeline.isActive())) return;
      if (spot) gsap.set(toggle, buttonOffset());
      subs.forEach(function (sub) {
        if (sub.open && sub.plus) gsap.set(sub.plus, { x: rollDistance(sub) });
      });
    });

    // Browser back to a cached page: start with a closed menu
    window.addEventListener('pageshow', function (event) {
      if (event.persisted && isOpen) close();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
} catch (error) {
  console.error('[ph-site] 32-nav-menu.js', error);
}

// 33-side-panel.js
try {
/* SIDE PANEL: a button opens a white panel that slides in from the right while the page behind it darkens, with the timing of the nav menu. The blocks inside come up one by one. Used for "Project details" on the case pages. Closes on the cross, Escape or a click next to the panel; focus moves into the panel and back to the button. Hooks: [data-panel="open"] on the button, with aria-controls = the id of the panel; around the panel [data-panel="wrap"] with [data-panel="overlay"] and [data-panel="tile"] (the panel itself, carries the id), inside it [data-panel="close"] and [data-panel="body"] (scrolls; its direct children are the blocks). Closed state lives in Global Custom Code > Case panel. In the Designer the panel sits open below the page, so it can be edited. Without GSAP or with reduced motion it opens and closes at once */
(function () {
  var config = {
    open: 0.7,      // seconds for the panel to slide in
    close: 0.7,
    ease: bezier(0.5, 0.5, 0, 1), // same curve as the nav menu
    first: 0.2,     // seconds after the click before the first block comes up
    items: 0.8,     // seconds per block
    stagger: 0.07,  // seconds between blocks
    rise: 32        // px each block travels up
  };

  /* A CSS cubic-bezier as a GSAP easing function */
  function bezier(x1, y1, x2, y2) {
    function at(t, a, b) {
      return 3 * a * t * (1 - t) * (1 - t) + 3 * b * t * t * (1 - t) + t * t * t;
    }
    return function (x) {
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      var low = 0;
      var high = 1;
      var t = x;
      for (var i = 0; i < 24; i++) {
        if (at(t, x1, x2) < x) low = t;
        else high = t;
        t = (low + high) / 2;
      }
      return at(t, y1, y2);
    };
  }

  function part(root, name) {
    return root.querySelector('[data-panel="' + name + '" i]');
  }

  function setup(button) {
    var tile = document.getElementById(button.getAttribute('aria-controls') || '');
    var wrap = tile ? tile.closest('[data-panel="wrap" i]') : null;
    if (!wrap || button.dataset.panelReady) return;
    button.dataset.panelReady = 'true';

    var overlay = part(wrap, 'overlay');
    var body = part(tile, 'body');
    var blocks = body ? Array.prototype.slice.call(body.children) : [];
    var gsap = window.gsap;
    var still = window.matchMedia('(prefers-reduced-motion: reduce)');
    var isOpen = false;
    var shown = false;
    var timeline = null;

    function time(seconds) {
      return still.matches ? 0 : seconds;
    }

    // How far the panel has to move to be fully off screen, its margin included
    function away() {
      return window.innerWidth - tile.offsetLeft + 1;
    }

    function open() {
      if (isOpen) return;
      isOpen = true;
      button.setAttribute('aria-expanded', 'true');
      wrap.setAttribute('data-state', 'open');
      if (window.lenis) window.lenis.stop();
      if (gsap) {
        if (timeline) timeline.kill();
        if (!shown) {
          shown = true;
          if (body) body.scrollTop = 0;
          gsap.set(tile, { x: away() });
          if (overlay) gsap.set(overlay, { opacity: 0 });
          gsap.set(blocks, { y: config.rise, opacity: 0 });
        }
        timeline = gsap.timeline();
        if (overlay) timeline.to(overlay, { opacity: 1, duration: time(config.open), ease: config.ease }, 0);
        timeline.to(tile, { x: 0, duration: time(config.open), ease: config.ease }, 0);
        timeline.to(blocks, {
          y: 0, opacity: 1, duration: time(config.items), ease: 'power3.out', stagger: time(config.stagger)
        }, time(config.first));
      }
      tile.focus({ preventScroll: true });
    }

    function closed() {
      wrap.setAttribute('data-state', 'closed');
      shown = false;
    }

    function close() {
      if (!isOpen) return;
      isOpen = false;
      button.setAttribute('aria-expanded', 'false');
      if (window.lenis) window.lenis.start();
      button.focus({ preventScroll: true });
      if (!gsap) {
        closed();
        return;
      }
      if (timeline) timeline.kill();
      timeline = gsap.timeline({ onComplete: closed });
      if (overlay) timeline.to(overlay, { opacity: 0, duration: time(config.close), ease: config.ease }, 0);
      timeline.to(tile, { x: away(), duration: time(config.close), ease: config.ease }, 0);
    }

    button.addEventListener('click', open);
    if (overlay) overlay.addEventListener('click', close);
    Array.prototype.forEach.call(tile.querySelectorAll('[data-panel="close" i]'), function (cross) {
      cross.addEventListener('click', close);
    });

    document.addEventListener('keydown', function (event) {
      if (!isOpen) return;
      if (event.key === 'Escape') {
        close();
        return;
      }
      if (event.key !== 'Tab') return;
      // Keep the focus inside the panel. Empty links are hidden and can't take focus
      var stops = Array.prototype.filter.call(tile.querySelectorAll('a[href], button:not([disabled])'), function (el) {
        return el.offsetParent !== null;
      });
      if (!stops.length) return;
      var first = stops[0];
      var last = stops[stops.length - 1];
      var at = document.activeElement;
      if (event.shiftKey && (at === first || at === tile)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (at === last || !tile.contains(at))) {
        event.preventDefault();
        first.focus();
      }
    });

    // Browser back to a cached page: start with a closed panel
    window.addEventListener('pageshow', function (event) {
      if (event.persisted && isOpen) close();
    });
  }

  function init() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-panel="open" i]'), setup);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
} catch (error) {
  console.error('[ph-site] 33-side-panel.js', error);
}

// 34-footer-parallax.js
try {
/* FOOTER PARALLAX (after Osmo's Footer Parallax Effect): while the footer scrolls into view, its content slides up from a quarter of its height lower down in the clip of the footer (so it seems to come out from under the page), and a dark layer over it fades from half to none. Hooks in the Footer component: [data-footer-parallax="wrap"] (the clipping root, also the scroll trigger), [data-footer-parallax="inner"] (the footer that moves), [data-footer-parallax="dark"] (the dark layer, opacity 0 natively). Without GSAP/ScrollTrigger or with reduced motion the footer just sits still */
(function () {
  var config = {
    shift: -25,   // percent of the footer height the content starts above its place
    dark: 0.5     // opacity of the dark layer at the start
  };

  function hook(root, name) {
    return root.querySelector('[data-footer-parallax="' + name + '" i]');
  }

  function init() {
    if (!window.gsap || !window.ScrollTrigger) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    gsap.registerPlugin(ScrollTrigger);

    document.querySelectorAll('[data-footer-parallax="wrap" i]').forEach(function (wrap) {
      if (wrap.dataset.footerParallaxReady) return;
      wrap.dataset.footerParallaxReady = 'true';
      var inner = hook(wrap, 'inner');
      var dark = hook(wrap, 'dark');
      if (!inner && !dark) return;

      var timeline = gsap.timeline({
        scrollTrigger: {
          trigger: wrap,
          start: 'clamp(top bottom)',
          end: 'clamp(top top)',
          scrub: true
        }
      });
      if (inner) timeline.from(inner, { yPercent: config.shift, ease: 'none' }, 0);
      if (dark) timeline.from(dark, { opacity: config.dark, ease: 'none' }, 0);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
} catch (error) {
  console.error('[ph-site] 34-footer-parallax.js', error);
}

// 35-footer-reveal.js
try {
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
} catch (error) {
  console.error('[ph-site] 35-footer-reveal.js', error);
}

// 36-svg-draw.js
try {
/* SVG DRAW. Hooks: [data-svg-draw="wrapper"] around cards whose visual is an SVG image (img with an .svg src, set in Webflow as usual). Each SVG is fetched and placed inline, then fades in (the card's gradient box stays) while it draws itself left to right once its card has finished arriving (its [data-scroll-stagger="item"] is fully faded in) and 90% of the graph is on screen (70% on mobile); graphs that are ready at the same moment start 0.2s apart (not on mobile): lines draw, ticks and labels fade in, dots pop (lowest first), dashed lines, hatching and gradient fills wipe in just behind the lines (hatching inside circles waits until the circles are drawn). Plays again after the card has left the screen downwards. Optional on the wrapper: [data-svg-draw-duration] = sweep length in seconds (default 1.4). Without GSAP, with reduced motion or if the fetch fails, the image stays as it is */
(function () {
  var config = {
    sweep: 1.4,       // seconds for the draw to cross the whole graph
    loop: 1.6,        // seconds to draw a closed shape (circle); the circles graph plays slower on purpose
    lineMin: 0.3,     // shortest line draw
    areaLag: 0.3,     // hatching and fills follow the lines by this much
    rise: 0.35,       // extra delay for dots and labels higher up in the graph
    pop: 0.45,
    boxFade: 1.6,     // the graph fades in over this time as it starts (the box and its gradient stay visible)
    fade: 0.45,
    arrived: 0.97,    // card opacity at which the card counts as arrived
    inView: 0.9,      // part of the graph that must be on screen before it starts
    gap: 0.2,         // graphs in one wrapper that are ready together start this many seconds apart
    ease: 'power1.out'
  };

  // Mobile (cards stacked): each graph starts on its own as it scrolls up, a bit earlier and with a shorter box fade
  var mobile = {
    query: '(max-width: 767px)',
    inView: 0.7,
    boxFade: 1.2,
    gap: 0
  };

  function setting(name) {
    return window.matchMedia(mobile.query).matches && name in mobile ? mobile[name] : config[name];
  }

  var uid = 0;
  var SHAPES = 'path,rect,circle,ellipse,line,polyline,polygon';

  function prefixIds(text, prefix) {
    return text
      .replace(/\bid="([^"]+)"/g, 'id="' + prefix + '$1"')
      .replace(/url\(#([^)]+)\)/g, 'url(#' + prefix + '$1)')
      .replace(/href="#([^"]+)"/g, 'href="#' + prefix + '$1"');
  }

  function inlineSvg(img, text) {
    var holder = document.createElement('div');
    holder.innerHTML = prefixIds(text, 'sd' + (++uid) + '-');
    var svg = holder.querySelector('svg');
    if (!svg) return null;
    if (!svg.getAttribute('viewBox')) {
      svg.setAttribute('viewBox', '0 0 ' + (parseFloat(svg.getAttribute('width')) || 100) + ' ' + (parseFloat(svg.getAttribute('height')) || 100));
    }
    svg.removeAttribute('width');
    svg.removeAttribute('height');
    if (img.getAttribute('class')) svg.setAttribute('class', img.getAttribute('class'));
    if (img.getAttribute('style')) svg.setAttribute('style', img.getAttribute('style'));
    var alt = (img.getAttribute('alt') || '').trim();
    if (alt) {
      svg.setAttribute('role', 'img');
      svg.setAttribute('aria-label', alt);
    } else {
      svg.setAttribute('aria-hidden', 'true');
    }
    svg.setAttribute('focusable', 'false');
    img.parentNode.replaceChild(svg, img);
    return svg;
  }

  function hidden(el) {
    return !!el.closest('defs, mask, clipPath, pattern, symbol, marker');
  }

  function attr(el, name) {
    var v = (el.getAttribute(name) || '').trim();
    return v === 'none' ? '' : v;
  }

  function box(el) {
    try { return el.getBBox(); } catch (e) { return { x: 0, y: 0, width: 0, height: 0 }; }
  }

  function intersect(a, b) {
    var x = Math.max(a.x, b.x), y = Math.max(a.y, b.y);
    var r = Math.min(a.x + a.width, b.x + b.width), btm = Math.min(a.y + a.height, b.y + b.height);
    return { x: x, y: y, width: Math.max(0, r - x), height: Math.max(0, btm - y) };
  }

  // Visible part of a masked group: its own box cut by every mask in it
  function maskedBox(svg, g, vb) {
    var result = intersect(box(g), vb);
    [g].concat([].slice.call(g.querySelectorAll('[mask]'))).forEach(function (el) {
      var m = /url\(#([^)]+)\)/.exec(el.getAttribute('mask') || '');
      var mask = m && svg.querySelector('[id="' + m[1] + '"]');
      if (!mask) return;
      [].slice.call(mask.querySelectorAll(SHAPES)).forEach(function (shape) {
        result = intersect(result, box(shape));
      });
    });
    return result;
  }

  // Wrap an element in a group with its own clip rect, so it can wipe in from the left
  function addWipe(svg, el, area, vb) {
    var ns = 'http://www.w3.org/2000/svg';
    var defs = svg.querySelector('defs') || svg.insertBefore(document.createElementNS(ns, 'defs'), svg.firstChild);
    var id = 'sd' + (++uid) + '-wipe';
    var clip = document.createElementNS(ns, 'clipPath');
    clip.setAttribute('id', id);
    clip.setAttribute('clipPathUnits', 'userSpaceOnUse');
    var rect = document.createElementNS(ns, 'rect');
    rect.setAttribute('x', area.x);
    rect.setAttribute('y', vb.y - vb.height);
    rect.setAttribute('width', 0);
    rect.setAttribute('height', vb.height * 3);
    clip.appendChild(rect);
    defs.appendChild(clip);
    var g = document.createElementNS(ns, 'g');
    g.setAttribute('clip-path', 'url(#' + id + ')');
    el.parentNode.insertBefore(g, el);
    g.appendChild(el);
    return rect;
  }

  function build(svg, sweep) {
    var vbv = svg.viewBox.baseVal;
    var vb = { x: vbv.x, y: vbv.y, width: vbv.width, height: vbv.height };
    var tl = gsap.timeline({ paused: true });
    var at = function (x) { return Math.max(0, Math.min(1, (x - vb.x) / vb.width)) * sweep; };
    var lift = function (bb) { return (vb.y + vb.height - (bb.y + bb.height)) / vb.height * config.rise; };

    var wipes = [];
    var loops = [];
    var masked = [].slice.call(svg.querySelectorAll('[mask]')).filter(function (el) {
      return !hidden(el) && !el.parentNode.closest('[mask]');
    });
    masked.forEach(function (g) { wipes.push({ el: g, area: maskedBox(svg, g, vb), lag: config.areaLag }); });

    [].slice.call(svg.querySelectorAll(SHAPES)).forEach(function (el) {
      if (hidden(el) || el.closest('[mask]')) return;
      var fill = attr(el, 'fill');
      var stroke = attr(el, 'stroke');
      var bb = box(el);
      if (fill.indexOf('url(') === 0 || stroke.indexOf('url(') === 0) {
        wipes.push({ el: el, area: intersect(bb, vb), lag: config.areaLag });
        return;
      }
      if (stroke && !fill) {
        var d = el.getAttribute('d') || '';
        var parts = el.tagName.toLowerCase() === 'path' ? (d.match(/m/gi) || []).length : 1;
        if (Math.max(bb.width, bb.height) < 14) {
          tl.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.3, ease: 'none' }, at(bb.x + bb.width / 2));
        } else if (parts > 1) {
          wipes.push({ el: el, area: intersect(bb, vb), lag: 0 });
        } else {
          var len = el.getTotalLength ? el.getTotalLength() : 0;
          if (!len) return;
          var closed = /z\s*$/i.test(d) || el.tagName.toLowerCase() === 'circle';
          var start = at(bb.x);
          var dur = closed ? config.loop : Math.max(config.lineMin, at(bb.x + bb.width) - start);
          if (closed) loops.push({ box: bb, end: start + dur });
          tl.fromTo(el,
            { strokeDasharray: len + ' ' + len, strokeDashoffset: len },
            { strokeDashoffset: 0, duration: dur, ease: closed ? 'power2.inOut' : 'none' },
            start);
        }
        return;
      }
      if (fill) {
        if (bb.width <= 12 && bb.height <= 12) {
          tl.fromTo(el,
            { scale: 0, transformOrigin: '50% 50%' },
            { scale: 1, duration: config.pop, ease: 'back.out(2.2)' },
            at(bb.x + bb.width / 2) + lift(bb));
        } else {
          tl.fromTo(el,
            { opacity: 0, y: 4 },
            { opacity: 1, y: 0, duration: config.fade, ease: 'power2.out' },
            at(bb.x) + lift(bb) + 0.15);
        }
      }
    });

    wipes.forEach(function (w) {
      if (!w.area.width) return;
      var rect = addWipe(svg, w.el, w.area, vb);
      var start = at(w.area.x) + w.lag;
      // Hatching inside closed shapes waits until those shapes are almost drawn
      if (w.lag) loops.forEach(function (l) {
        if (intersect(l.box, w.area).width > 0) start = Math.max(start, l.end - 0.25);
      });
      var dur = Math.max(0.2, at(w.area.x + w.area.width) - at(w.area.x));
      tl.fromTo(rect, { attr: { width: 0 } }, { attr: { width: w.area.width + 1 }, duration: dur, ease: 'none' }, start);
    });

    // Start with the first thing that moves, so every graph begins the moment its card lands
    var first = Infinity;
    tl.getChildren(false).forEach(function (c) { first = Math.min(first, c.startTime()); });
    if (first > 0 && first < Infinity) tl.shiftChildren(-first);

    tl.progress(0);
    return tl;
  }

  function setup(img, sweep, group) {
    var visual = img.parentNode;
    var item = img.closest('[data-scroll-stagger="item" i]');
    var tl = null;
    var graph = null; // the inline SVG: only the graph fades, the box and its gradient stay
    var player = null;
    var played = false;
    var watching = false;

    function opacityOk() {
      return !item || parseFloat(gsap.getProperty(item, 'opacity')) >= config.arrived;
    }

    function play() {
      if (!tl || played) return;
      played = true;
      if (player) player.kill();
      var now = gsap.ticker.time;
      var delay = Math.max(0, group.last + setting('gap') - now);
      group.last = now + delay;
      player = gsap.timeline({ delay: delay })
        .fromTo(graph, { opacity: 0 }, { opacity: 1, duration: setting('boxFade'), ease: 'power1.out' }, 0)
        .to(tl, { progress: 1, duration: tl.duration(), ease: config.ease }, 0);
    }

    function reset() {
      if (!tl) return;
      played = false;
      if (player) player.kill();
      tl.progress(0);
      gsap.set(graph, { opacity: 0 });
    }

    function check() {
      if (!tl) return;
      if (played) {
        if (item && parseFloat(gsap.getProperty(item, 'opacity')) < 0.05) reset();
        return;
      }
      var r = visual.getBoundingClientRect();
      var onScreen = Math.min(r.bottom, window.innerHeight) - Math.max(r.top, 0);
      if (opacityOk() && onScreen >= Math.min(r.height, window.innerHeight) * setting('inView')) play();
    }

    function watch(on) {
      if (on === watching) return;
      watching = on;
      if (on) gsap.ticker.add(check); else gsap.ticker.remove(check);
    }

    ScrollTrigger.create({
      trigger: visual,
      start: 'top bottom',
      end: 'bottom top',
      onToggle: function (self) { watch(self.isActive); },
      onLeaveBack: reset
    });

    fetch(img.getAttribute('src') || img.currentSrc)
      .then(function (r) { return r.ok ? r.text() : Promise.reject(); })
      .then(function (text) {
        var svg = inlineSvg(img, text);
        if (!svg) return;
        tl = build(svg, sweep);
        graph = svg;
        gsap.set(graph, { opacity: 0 });
        check();
      })
      .catch(function () {});
  }

  function init() {
    if (!window.gsap || !window.ScrollTrigger || !window.fetch) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    gsap.registerPlugin(ScrollTrigger);

    gsap.utils.toArray('[data-svg-draw="wrapper" i]').forEach(function (wrapper) {
      var sweep = parseFloat(wrapper.getAttribute('data-svg-draw-duration'));
      if (isNaN(sweep) || sweep <= 0) sweep = config.sweep;
      var group = { last: -Infinity };
      [].slice.call(wrapper.querySelectorAll('img')).forEach(function (img) {
        var src = (img.getAttribute('src') || img.currentSrc || '').split('?')[0];
        if (/\.svg$/i.test(src)) setup(img, sweep, group);
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
} catch (error) {
  console.error('[ph-site] 36-svg-draw.js', error);
}

// 37-svg-visuals.js
try {
/* SVG VISUALS: full website screens exported from Figma as SVG (e.g. the Altura case) that play like the How it works visuals. Hook: [data-svg-visual] on an Image element with an .svg asset. Shortly before it scrolls into view the SVG is fetched and placed inline; each [data-how-part] group inside it plays once when that part of the screen is in view. Hooks inside the SVG file: [data-how-anim] = "rise" | "card" | "item" | "check" | "pop" | "line" | "fade" | "cursor" | "grow" | "wipe" | "press", [data-how-at] = start in seconds within its part, [data-how-time] = draw time of a line, wipe (text that writes itself from left to right) or grow, [data-how-dir] = "down" for a wipe from top to bottom, [data-how-x] / [data-how-y] = where a cursor comes from, in SVG units, [data-how-side] = side the cursor comes from (-1 left, 1 right), [data-how-axis] = "x" | "y" | "both" and [data-how-origin] = "x y" in SVG units for grow (chart bars, areas and radars that grow from their axis). The SVG markup is the end state. Without GSAP, with reduced motion or if the fetch fails, the image stays as it is */
(function () {
  var config = {
    start: 'top 75%',
    startMobile: 'top 85%', // below 768px the screens are small, so they are in view sooner
    mobile: 767,
    preload: '100% 0px', // fetch when the image is one screen away
    rise: { y: 36, duration: 0.8, ease: 'power3.out' }, // y in SVG units (the screens are 2500 wide)
    card: { y: 34, scale: 0.96, duration: 0.7, ease: 'power3.out' },
    item: { opacity: 0.35, duration: 0.45, ease: 'power1.out' },
    check: { scale: 0.4, duration: 0.45, ease: 'back.out(2)' },
    pop: { scale: 0.6, duration: 0.5, ease: 'back.out(2)' },
    line: { duration: 0.8, ease: 'power2.inOut' },
    fade: { duration: 0.6, ease: 'power1.out' },
    grow: { duration: 1, ease: 'power3.out' },
    wipe: { duration: 0.7, ease: 'none' },
    press: { scale: 0.93, duration: 0.14, ease: 'power2.inOut' },
    cursor: { x: 120, y: 40, duration: 1.1, ease: 'power3.inOut' }
  };
  var uid = 0;

  function number(el, name, fallback) {
    var value = parseFloat(el.getAttribute(name));
    return isNaN(value) ? fallback : value;
  }

  // Unique ids per SVG, so gradients and clips of two visuals never mix
  function inline(img, text) {
    var prefix = 'sv' + (++uid) + '-';
    var holder = document.createElement('div');
    holder.innerHTML = text
      .replace(/\bid="([^"]+)"/g, 'id="' + prefix + '$1"')
      .replace(/url\(#([^)]+)\)/g, 'url(#' + prefix + '$1)');
    var svg = holder.querySelector('svg');
    if (!svg) return null;
    if (!svg.getAttribute('viewBox')) {
      svg.setAttribute('viewBox', '0 0 ' + svg.getAttribute('width') + ' ' + svg.getAttribute('height'));
    }
    svg.removeAttribute('width');
    svg.removeAttribute('height');
    svg.setAttribute('class', img.getAttribute('class') || '');
    svg.setAttribute('focusable', 'false');
    var alt = (img.getAttribute('alt') || '').trim();
    if (alt) {
      svg.setAttribute('role', 'img');
      svg.setAttribute('aria-label', alt);
    } else {
      svg.setAttribute('aria-hidden', 'true');
    }
    return svg;
  }

  function add(tl, el) {
    var type = (el.getAttribute('data-how-anim') || '').trim().toLowerCase();
    var c = config[type];
    if (!c || typeof c !== 'object') return;
    var at = Math.max(0, number(el, 'data-how-at', 0));
    var from = { opacity: 0 };
    var to = { opacity: 1, duration: c.duration, ease: c.ease, clearProps: 'transform,opacity' };

    if (type === 'press') {
      tl.to(el, { scale: c.scale, duration: c.duration, ease: c.ease, transformOrigin: '50% 50%', yoyo: true, repeat: 1, clearProps: 'transform' }, at);
      return;
    }
    if (type === 'wipe') {
      var down = (el.getAttribute('data-how-dir') || '').trim().toLowerCase() === 'down';
      from = { clipPath: down ? 'inset(-2% -20% 103% -20%)' : 'inset(-20% 103% -20% -2%)' };
      to = {
        clipPath: down ? 'inset(-2% -20% -2% -20%)' : 'inset(-20% -2% -20% -2%)',
        duration: number(el, 'data-how-time', c.duration),
        ease: c.ease,
        clearProps: 'clipPath'
      };
    } else if (type === 'line') {
      var length = el.getTotalLength ? Math.ceil(el.getTotalLength()) : 0;
      if (!length) return;
      from = { strokeDasharray: length + ' ' + length, strokeDashoffset: length };
      to = {
        strokeDashoffset: 0,
        duration: number(el, 'data-how-time', c.duration),
        ease: c.ease,
        clearProps: 'strokeDasharray,strokeDashoffset'
      };
    } else if (type === 'item') {
      from.opacity = c.opacity;
    } else if (type === 'grow') {
      var axis = (el.getAttribute('data-how-axis') || 'both').trim().toLowerCase();
      var origin = (el.getAttribute('data-how-origin') || '').trim();
      from = {};
      if (axis !== 'y') { from.scaleX = 0; to.scaleX = 1; }
      if (axis !== 'x') { from.scaleY = 0; to.scaleY = 1; }
      to.duration = number(el, 'data-how-time', c.duration);
      if (origin) from.svgOrigin = origin; else from.transformOrigin = '50% 50%';
      delete to.opacity;
    } else if (type === 'cursor') {
      from.x = number(el, 'data-how-x', c.x * number(el, 'data-how-side', 1));
      from.y = number(el, 'data-how-y', c.y);
      to.x = 0;
      to.y = 0;
    } else {
      if (c.y) { from.y = c.y; to.y = 0; }
      if (c.scale) {
        from.scale = c.scale;
        from.transformOrigin = '50% 50%';
        to.scale = 1;
      }
    }
    tl.fromTo(el, from, to, at);
  }

  function animate(svg) {
    svg.querySelectorAll('[data-how-part]').forEach(function (part) {
      var tl = gsap.timeline({
        scrollTrigger: {
          trigger: part,
          start: function () { return window.innerWidth <= config.mobile ? config.startMobile : config.start; },
          toggleActions: 'play none none none'
        }
      });
      part.querySelectorAll('[data-how-anim]').forEach(function (el) { add(tl, el); });
    });
  }

  function load(img) {
    fetch(img.currentSrc || img.src)
      .then(function (response) { return response.ok ? response.text() : Promise.reject(); })
      .then(function (text) {
        var svg = inline(img, text);
        if (!svg || !img.parentNode) return;
        img.parentNode.replaceChild(svg, img);
        animate(svg);
      })
      .catch(function () {});
  }

  function init() {
    if (!window.gsap || !window.ScrollTrigger || !window.fetch || !window.IntersectionObserver) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var images = Array.prototype.slice.call(document.querySelectorAll('img[data-svg-visual]')).filter(function (img) {
      return /\.svg(\?|$)/i.test(img.getAttribute('src') || '');
    });
    if (!images.length) return;
    gsap.registerPlugin(ScrollTrigger);
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        observer.unobserve(entry.target);
        load(entry.target);
      });
    }, { rootMargin: config.preload });
    images.forEach(function (img) { observer.observe(img); });
  }

  // Shared with CASE COMPARE, which plays its own SVG
  window.phSvgVisuals = { inline: inline, add: add };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
} catch (error) {
  console.error('[ph-site] 37-svg-visuals.js', error);
}

// 38-layout-refresh.js
try {
/* LAYOUT REFRESH: keeps every scroll animation on its real position. ScrollTrigger measures the page once at load, but lazy images (e.g. the large visuals on the case pages) give the page its full height later, so everything below them (footer reveal, footer parallax) would play far too early. When the height of the page changes, all positions are measured again. No hooks: works on every page. Without GSAP/ScrollTrigger it does nothing */
(function () {
  var config = {
    delay: 120,     // ms the height has to be stable before measuring again
    maxWait: 400,   // ms after which it measures anyway, so a row of loading images can't postpone it
    threshold: 4    // px: smaller changes are ignored
  };

  function init() {
    if (!window.gsap || !window.ScrollTrigger || !window.ResizeObserver) return;
    var measured = -1; // the first callback only stores the height
    var timer = 0;
    var waitingSince = 0;

    function height() {
      return document.body.offsetHeight;
    }

    function refresh() {
      timer = 0;
      waitingSince = 0;
      if (Math.abs(height() - measured) < config.threshold) return;
      ScrollTrigger.refresh();
      measured = height();
    }

    new ResizeObserver(function () {
      if (measured < 0) {
        measured = height();
        return;
      }
      if (Math.abs(height() - measured) < config.threshold) return;
      var now = Date.now();
      if (!waitingSince) waitingSince = now;
      clearTimeout(timer);
      timer = setTimeout(refresh, Math.max(0, Math.min(config.delay, waitingSince + config.maxWait - now)));
    }).observe(document.body);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
} catch (error) {
  console.error('[ph-site] 38-layout-refresh.js', error);
}

// 39-case-hero.js
try {
/* CASE HERO: the image at the top of a case page becomes a short scene. It starts zoomed in on the client's headline, the page builds itself up and the camera pulls back until the whole screen is visible. Hook: [data-case-hero="URL"] on the wrapper of the hero image (position relative, overflow hidden); the URL is an SVG file with the layers of the scene, the image inside the wrapper is the end frame. The intro (headline, text, buttons) plays when the top of the image comes in view, the rest once enough of it is visible. In the SVG file, on <svg>: viewBox = the end frame, [data-camera] = "x y width" where the camera starts, [data-camera-at] / [data-camera-time] = start and duration in seconds, [data-screen] = colour behind the scene while it loads. On each layer (<image>, or <rect> for a frosted panel): [data-part] = "intro" | "build", [data-anim] = one or more of "rise" | "drop" | "mask" | "reveal" | "slide" | "pop" | "zoom" | "wipe" | "grow", [data-at] = start in seconds within its part, one per animation, [data-radius] = corner radius, [data-glass] = blur behind the panel. All sizes in viewBox units. Without GSAP, with reduced motion or if the file fails to load, the image stays as it is */
(function () {
  var config = {
    intro: 'top 92%',
    build: 'top 58%',
    handover: 1.05 // the camera can start this many seconds into the intro
  };

  function number(el, name, fallback) {
    var value = parseFloat(el.getAttribute(name));
    return isNaN(value) ? fallback : value;
  }

  var animations = {
    rise: function (tl, el, at) {
      tl.fromTo(el, { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.8, ease: 'power3.out' }, at);
    },
    drop: function (tl, el, at) {
      tl.fromTo(el, { autoAlpha: 0, y: -24 }, { autoAlpha: 1, y: 0, duration: 0.8, ease: 'power3.out' }, at);
    },
    mask: function (tl, el, at) {
      tl.fromTo(el.firstChild, { yPercent: 110 }, { yPercent: 0, duration: 1, ease: 'power4.out' }, at);
    },
    reveal: function (tl, el, at, radius) {
      tl.fromTo(el,
        { clipPath: 'inset(100% 0% 0% 0% round ' + radius + 'px)' },
        { clipPath: 'inset(0% 0% 0% 0% round ' + radius + 'px)', duration: 1.4, ease: 'power3.inOut' }, at);
      tl.fromTo(el.firstChild, { scale: 1.25 }, { scale: 1, duration: 2, ease: 'power3.out' }, at + 0.2);
    },
    slide: function (tl, el, at) {
      tl.fromTo(el, { autoAlpha: 0, y: 90 }, { autoAlpha: 1, y: 0, duration: 1, ease: 'power4.out' }, at);
    },
    pop: function (tl, el, at) {
      tl.fromTo(el, { autoAlpha: 0, y: 40, scale: 0.85 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.7, ease: 'power3.out' }, at);
    },
    zoom: function (tl, el, at) {
      tl.fromTo(el, { scale: 0 }, { scale: 1, duration: 0.6, ease: 'back.out(2)' }, at);
    },
    wipe: function (tl, el, at) {
      tl.fromTo(el, { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.3, ease: 'power2.inOut' }, at);
    },
    grow: function (tl, el, at) {
      tl.fromTo(el, { scaleX: 0, transformOrigin: '0% 50%' }, { scaleX: 1, duration: 0.55, ease: 'power2.out' }, at);
    }
  };

  function createLayer(node) {
    var el = document.createElement('div');
    var radius = number(node, 'data-radius', 0);
    el.setAttribute('data-case-hero-layer', node.getAttribute('data-layer') || '');
    el.style.cssText = 'position:absolute;overflow:hidden;padding:0;' +
      'left:' + number(node, 'x', 0) + 'px;top:' + number(node, 'y', 0) + 'px;' +
      'width:' + number(node, 'width', 0) + 'px;height:' + number(node, 'height', 0) + 'px;' +
      (radius ? 'border-radius:' + radius + 'px;' : '');
    var src = node.getAttribute('href');
    if (src) {
      var img = document.createElement('img');
      img.alt = '';
      img.src = src;
      img.style.cssText = 'display:block;width:100%;height:100%;max-width:none;object-fit:fill';
      el.appendChild(img);
    } else {
      var glass = 'blur(' + number(node, 'data-glass', 0) + 'px)';
      el.style.background = 'rgba(255,255,255,' + number(node, 'fill-opacity', 1) + ')';
      el.style.webkitBackdropFilter = glass;
      el.style.backdropFilter = glass;
    }
    return el;
  }

  function build(wrapper, text) {
    var svg = new DOMParser().parseFromString(text, 'image/svg+xml').documentElement;
    var box = (svg.getAttribute('viewBox') || '').split(/[\s,]+/).map(Number);
    var from = (svg.getAttribute('data-camera') || '').split(/[\s,]+/).map(Number);
    var nodes = Array.prototype.slice.call(svg.querySelectorAll('[data-layer]'));
    if (box.length !== 4 || from.length !== 3 || !nodes.length) return Promise.reject();

    var stage = document.createElement('div');
    stage.setAttribute('aria-hidden', 'true');
    stage.style.cssText = 'position:absolute;inset:0;overflow:hidden;padding:0';
    var scene = document.createElement('div');
    scene.style.cssText = 'position:absolute;left:0;top:0;padding:0;transform-origin:0 0;width:' + box[2] + 'px;height:' + box[3] + 'px';
    stage.appendChild(scene);

    var intro = gsap.timeline({ paused: true });
    var rest = gsap.timeline({ paused: true });
    var camera = { x: from[0], y: from[1], width: from[2] };

    function place() {
      var scale = wrapper.clientWidth / camera.width;
      scene.style.transform = 'scale(' + scale + ') translate(' + -camera.x + 'px,' + -camera.y + 'px)';
    }

    nodes.forEach(function (node) {
      var el = createLayer(node);
      scene.appendChild(el);
      var tl = (node.getAttribute('data-part') || '').trim().toLowerCase() === 'intro' ? intro : rest;
      var starts = (node.getAttribute('data-at') || '').trim().split(/\s+/);
      (node.getAttribute('data-anim') || '').trim().toLowerCase().split(/\s+/).forEach(function (name, i) {
        if (animations[name]) animations[name](tl, el, parseFloat(starts[i]) || 0, number(node, 'data-radius', 0));
      });
    });

    rest.to(camera, {
      x: box[0],
      y: box[1],
      width: box[2],
      duration: number(svg, 'data-camera-time', 2.3),
      ease: 'power3.inOut',
      onUpdate: place
    }, number(svg, 'data-camera-at', 0));

    var images = Array.prototype.slice.call(scene.querySelectorAll('img'));
    return Promise.all(images.map(function (img) { return img.decode(); })).then(function () {
      wrapper.appendChild(stage);
      // Render every start state before the first frame
      intro.progress(1).progress(0);
      rest.progress(1).progress(0);
      place();
      if (window.ResizeObserver) new ResizeObserver(place).observe(wrapper);
      else window.addEventListener('resize', place);

      var visible = false;
      var ready = false;
      function go() { if (visible && ready) rest.play(); }
      intro.call(function () { ready = true; go(); }, null, config.handover);

      ScrollTrigger.create({ trigger: wrapper, start: config.intro, once: true, onEnter: function () { intro.play(); } });
      ScrollTrigger.create({ trigger: wrapper, start: config.build, once: true, onEnter: function () { visible = true; go(); } });
    });
  }

  function init() {
    if (!window.gsap || !window.ScrollTrigger || !window.fetch || !window.DOMParser) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    gsap.registerPlugin(ScrollTrigger);

    document.querySelectorAll('[data-case-hero]').forEach(function (wrapper) {
      var url = (wrapper.getAttribute('data-case-hero') || '').trim();
      var img = wrapper.querySelector('img');
      if (!url || !img || wrapper.dataset.caseHeroReady) return;
      wrapper.dataset.caseHeroReady = 'true';
      // The end frame waits, so it never flashes before the scene starts
      img.style.opacity = '0';
      function show() { img.style.opacity = ''; }
      fetch(url)
        .then(function (response) { return response.ok ? response.text() : Promise.reject(); })
        .then(function (text) {
          var screen = /data-screen="([^"]+)"/.exec(text);
          if (screen) wrapper.style.backgroundColor = screen[1];
          return build(wrapper, text);
        })
        .then(show, show);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
} catch (error) {
  console.error('[ph-site] 39-case-hero.js', error);
}

// 40-case-compare.js
try {
/* CASE COMPARE: before and after of a part of a client's website, e.g. the old homepage, the old homepage with handwritten notes, the new homepage. When it scrolls into view it plays once by itself, step by step: every next step fades in over the old page. A step that is an .svg file with the hooks of SVG VISUALS ([data-how-anim], [data-how-at], [data-how-time]) builds itself up each time it shows, e.g. the notes write themselves or the new section comes to life. The toggle at the top switches by hand, which stops the automatic play. Hooks: [data-case-compare] (wrapper) with inside it a COMPARE TOGGLE ([data-toggle-init]) whose buttons have [data-case-step], "old" for the first one and a name for each next one, e.g. "notes" | "new", and for each next step an Image element on top of the old one with [data-case-image] = the same name. On the page itself the last step is selected, so without scripts the result shows. With reduced motion the toggle switches without animation and nothing plays by itself */
(function () {
  var config = {
    start: 'top 60%',
    first: 0.8,   // seconds the old page shows before the next step
    hold: 2.2,    // seconds a step stays after its last movement
    fade: 0.9,
    fadeNotes: 0.4
  };

  function name(el, attribute) {
    return (el.getAttribute(attribute) || '').trim().toLowerCase();
  }

  function init() {
    if (!window.gsap) return;
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var tools = window.phSvgVisuals;

    document.querySelectorAll('[data-case-compare]').forEach(function (root) {
      var toggle = root.querySelector('[data-toggle-init]');
      var buttons = Array.prototype.slice.call(root.querySelectorAll('[data-case-step]'));
      if (!toggle || buttons.length < 2 || root.dataset.caseCompareReady) return;

      // Every step after the first one: its image, and for an .svg the timeline that builds it up
      var layers = buttons.slice(1).map(function (btn) {
        var step = name(btn, 'data-case-step');
        var image = Array.prototype.slice.call(root.querySelectorAll('[data-case-image]')).filter(function (el) {
          return name(el, 'data-case-image') === step;
        })[0];
        return { step: step, el: image, timeline: null, write: null };
      }).filter(function (layer) { return layer.el; });
      if (!layers.length) return;
      root.dataset.caseCompareReady = 'true';

      var first = name(buttons[0], 'data-case-step');
      var last = layers[layers.length - 1].step;
      var step = last;
      var auto = null;
      var played = false;

      function select(value) {
        buttons.forEach(function (btn) { if (name(btn, 'data-case-step') === value) btn.click(); });
      }

      function show(value, motion) {
        if (value === step) return;
        step = value;
        layers.forEach(function (layer) {
          var on = layer.step === value;
          var notes = layer.step === 'notes';
          var duration = !motion || (notes && on) ? 0 : (notes ? config.fadeNotes : config.fade);
          gsap.to(layer.el, { autoAlpha: on ? 1 : 0, duration: duration, ease: 'power2.inOut', overwrite: 'auto' });
          if (!layer.write) return;
          if (!on) {
            layer.timeline.pause();
            return;
          }
          // A fresh timeline, so every play starts with an empty page
          layer.timeline.kill();
          layer.timeline = layer.write();
          if (motion) layer.timeline.play();
          else layer.timeline.progress(1);
        });
      }

      // The toggle has its own script (click, arrow keys); this follows whichever button is selected
      new MutationObserver(function () {
        var active = buttons.filter(function (btn) { return btn.hasAttribute('data-toggle-active'); })[0];
        if (active) show(name(active, 'data-case-step'), !reduce);
      }).observe(toggle, { attributes: true, subtree: true, attributeFilter: ['data-toggle-active'] });

      if (reduce) {
        layers.forEach(function (layer) { gsap.set(layer.el, { autoAlpha: layer.step === last ? 1 : 0 }); });
        return;
      }

      layers.forEach(function (layer) { gsap.set(layer.el, { autoAlpha: 0 }); });
      step = first;
      select(first);

      function stop() {
        if (auto) auto.kill();
        auto = null;
        played = true;
      }
      toggle.addEventListener('pointerdown', stop);
      toggle.addEventListener('keydown', stop);

      function prepare(layer) {
        var url = layer.el.currentSrc || layer.el.src || '';
        if (!tools || !window.fetch || !/\.svg(\?|$)/i.test(url)) return Promise.resolve();
        return fetch(url)
          .then(function (response) { return response.ok ? response.text() : Promise.reject(); })
          .then(function (text) {
            var svg = tools.inline(layer.el, text);
            if (!svg) return;
            gsap.set(svg, { autoAlpha: step === layer.step ? 1 : 0 });
            layer.el.parentNode.replaceChild(svg, layer.el);
            layer.el = svg;
            layer.write = function () {
              var tl = gsap.timeline({ paused: true });
              svg.querySelectorAll('[data-how-anim]').forEach(function (el) { tools.add(tl, el); });
              return tl;
            };
            layer.timeline = layer.write();
            if (step === layer.step) layer.timeline.play();
          })
          .catch(function () {});
      }

      function play() {
        if (played || !window.ScrollTrigger) return;
        gsap.registerPlugin(ScrollTrigger);
        ScrollTrigger.create({
          trigger: root,
          start: config.start,
          once: true,
          onEnter: function () {
            if (played) return;
            auto = gsap.timeline();
            var at = config.first;
            layers.forEach(function (layer) {
              auto.call(select, [layer.step], at);
              at += (layer.timeline ? layer.timeline.duration() : 1.5) + config.hold;
            });
          }
        });
      }

      Promise.all(layers.map(prepare)).then(play);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
} catch (error) {
  console.error('[ph-site] 40-case-compare.js', error);
}
