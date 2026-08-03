/* ────────────────────────────────────────────────────────────
   Site footer "Last updated" auto-sync
   ────────────────────────────────────────────────────────────
   Rewrites the date in the .site-copy footer with the most
   recent of:
     1. The latest commit to the Portfolio-Website repository
     2. The latest Spatial Drift brief (articles.json publish time)

   Results are cached in sessionStorage for 1 hour so repeated
   page views within a session don't re-hit the GitHub API
   (unauthenticated limit: 60 req/hr/IP).

   Fails silently — if both fetches fail, the static date that
   is already in the HTML remains untouched.
──────────────────────────────────────────────────────────── */
(function () {
  var CACHE_KEY = 'site_last_updated_v1';
  var CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour

  var COMMITS_API =
    'https://api.github.com/repos/senthil4ocean/Portfolio-Website/commits/main';
  var DRIFT_FEED =
    'https://senthil4ocean.github.io/spatial-drift/articles.json';

  function formatDate(d) {
    try {
      return d.toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric'
      });
    } catch (e) {
      return null;
    }
  }

  function applyDate(dateStr) {
    if (!dateStr) return;
    var els = document.querySelectorAll('.site-copy');
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      // Replace only the date portion after "Last updated:"
      el.textContent = el.textContent.replace(
        /(Last updated:\s*)[^—]*$/,
        '$1' + dateStr
      );
    }
  }

  // 1) Serve from cache when fresh
  try {
    var cached = JSON.parse(sessionStorage.getItem(CACHE_KEY) || 'null');
    if (cached && Date.now() - cached.at < CACHE_TTL_MS && cached.date) {
      applyDate(cached.date);
      return;
    }
  } catch (e) { /* corrupt cache — ignore */ }

  // 2) Fetch both sources; use whichever is most recent
  var commitP = fetch(COMMITS_API)
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (j) {
      var iso =
        j && j.commit && j.commit.committer && j.commit.committer.date;
      return iso ? new Date(iso) : null;
    })
    .catch(function () { return null; });

  var driftP = fetch(DRIFT_FEED + '?t=' + Date.now(), { cache: 'no-store' })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (j) {
      var iso = j && (j.generated_iso || j.generated_at_utc);
      return iso ? new Date(iso) : null;
    })
    .catch(function () { return null; });

  Promise.all([commitP, driftP]).then(function (dates) {
    var valid = dates.filter(function (d) {
      return d instanceof Date && !isNaN(d);
    });
    if (valid.length === 0) return; // keep static date

    var latest = valid.sort(function (a, b) { return b - a; })[0];
    var pretty = formatDate(latest);
    if (!pretty) return;

    applyDate(pretty);
    try {
      sessionStorage.setItem(
        CACHE_KEY,
        JSON.stringify({ at: Date.now(), date: pretty })
      );
    } catch (e) { /* storage full/disabled — fine */ }
  });
})();
