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
