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
