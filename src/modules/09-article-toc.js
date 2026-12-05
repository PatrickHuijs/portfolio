/* ARTICLE: table of contents from rich text H2s + Ask AI summary links. Hooks: [data-toc="content"], [data-toc="list"], [data-toc="wrapper"], [data-ask-ai="chatgpt|claude|perplexity|gemini"]. Styles: .article_toc-link, .article_toc-number, .is-active */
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

    if (!('IntersectionObserver' in window)) return;
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var index = Array.prototype.indexOf.call(headings, entry.target);
        links.forEach(function (link, i) {
          link.classList.toggle('is-active', i === index);
        });
      });
    }, { rootMargin: '0px 0px -70% 0px' });
    headings.forEach(function (heading) {
      observer.observe(heading);
    });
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
