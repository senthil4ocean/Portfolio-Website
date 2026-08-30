/* ═══════════════════════════════════════════════════════════════
   B SENTHIL — shared blog loader
   ═══════════════════════════════════════════════════════════════
   Single source of truth for the post list: blog/blog-posts.json.
   Every page that shows blog cards uses this file, so adding a post
   means editing the JSON only — never the HTML.

   Usage — put an empty container on the page:

     <div class="blog-grid"
          data-blog-list
          data-blog-page="6"
          data-blog-more="loadMoreBtn"></div>

   Attributes:
     data-blog-list        required, marks the container
     data-blog-page        how many cards per batch      (default 6)
     data-blog-limit       hard cap on total cards shown (default: all)
     data-blog-more        id of a "load more" button    (optional)
     data-blog-src         path to the JSON              (default blog/blog-posts.json)

   Homepage uses data-blog-limit="4" with no button.
   Blog index uses data-blog-page="6" with a button.
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  function buildCard(post) {
    var card = document.createElement('article');
    card.className = 'blog-card reveal';
    card.innerHTML =
      '<div class="blog-meta">' +
        '<span class="date">' + post.date + '</span>' +
        '<span class="category">' + post.category + '</span>' +
        '<span class="readtime">' + post.read_time + '</span>' +
      '</div>' +
      '<h3>' + post.title + '</h3>' +
      '<p>' + post.excerpt + '</p>' +
      '<a href="' + post.html_file + '" class="blog-link">' +
        'Read transmission <span class="arrow">→</span></a>';
    return card;
  }

  // The page-load IntersectionObserver only watches elements that exist at
  // load time. Cards created here are added afterwards, so without this they
  // would keep .reveal's opacity:0 and the section would look empty.
  function reveal(cards) {
    requestAnimationFrame(function () {
      cards.forEach(function (el, i) {
        setTimeout(function () { el.classList.add('in'); }, i * 60);
      });
    });
  }

  function mount(container, posts) {
    var perPage = parseInt(container.getAttribute('data-blog-page'), 10) || 6;
    var cap     = parseInt(container.getAttribute('data-blog-limit'), 10) || posts.length;
    var total   = Math.min(cap, posts.length);
    var btn     = container.getAttribute('data-blog-more')
                ? document.getElementById(container.getAttribute('data-blog-more'))
                : null;
    var shown   = 0;

    function render() {
      var end = Math.min(shown + perPage, total);
      var added = [];
      for (var i = shown; i < end; i++) {
        var card = buildCard(posts[i]);
        container.appendChild(card);
        added.push(card);
      }
      shown = end;
      reveal(added);
      if (btn) btn.style.display = (shown >= total) ? 'none' : 'inline-flex';
    }

    if (btn) btn.addEventListener('click', render);
    render();
  }

  function init() {
    var containers = document.querySelectorAll('[data-blog-list]');
    if (!containers.length) return;

    var src = containers[0].getAttribute('data-blog-src') || 'blog/blog-posts.json';
    var bustedSrc = src + (src.indexOf('?') === -1 ? '?' : '&') + 'v=' + Date.now();

    fetch(bustedSrc, { cache: 'no-store' })
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status + ' fetching ' + src);
        return r.json();
      })
      .then(function (data) {
        var posts = (data && data.blogs) || [];
        containers.forEach(function (c) { mount(c, posts); });
      })
      .catch(function (err) {
        console.error('[blog-loader]', err);
        containers.forEach(function (c) {
          c.innerHTML = '<p style="color:var(--text-dim);grid-column:1/-1;">' +
            'Posts could not be loaded just now. ' +
            '<a href="blog.html" style="color:var(--accent-laser);">Open the journal</a>.</p>';
        });
      });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
