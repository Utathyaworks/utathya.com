/* site.js — everything on the page that is generated from data/publications.js
   and data/news.js: the numbers in the hero, the scrolling updates, the theme
   cards and the publication list. No dependencies, no build step. */
(function () {
  'use strict';

  var PUBS = (typeof publications !== 'undefined') ? publications : [];
  var THEMES = (typeof researchThemes !== 'undefined') ? researchThemes : [];
  var NEWS = (typeof news !== 'undefined') ? news : [];
  var TYPE_ORDER = ['conference', 'journal', 'workshop', 'challenge', 'preprint'];
  var TYPE_LABEL = { conference: 'Conference', journal: 'Journal', workshop: 'Workshop', challenge: 'Challenge', preprint: 'Preprint' };
  var TAG_LABEL = { career: 'Career', paper: 'Paper', service: 'Service', award: 'Award' };

  function $(sel, root) { return (root || document).querySelector(sel); }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function isUrl(u) { return typeof u === 'string' && /^https?:\/\//.test(u); }
  function reduced() { return window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; }

  /* ── Author helpers ─────────────────────────────────────────────── */
  function authorsOf(p) { return p.authors.split(',').map(function (s) { return s.trim(); }).filter(Boolean); }
  function clean(n) { return n.replace(/\*/g, ''); }
  function isMe(n) { return /^Aich U/.test(n); }
  function isLead(p) {
    var a = authorsOf(p);
    if (!a.length) return false;
    if (isMe(a[0])) return true;
    return a.some(function (n) { return isMe(n) && n.indexOf('*') > -1; });
  }
  function authorsHTML(p) {
    return authorsOf(p).map(function (n) { return isMe(n) ? '<b>' + esc(n) + '</b>' : esc(n); }).join(', ');
  }
  function themeLabel(id) {
    var t = THEMES.filter(function (x) { return x.id === id; })[0];
    return t ? t.label : id;
  }
  function hasYear(p) { return p.venue.indexOf(String(p.year)) > -1; }
  function shortVenue(p) { return p.venue.replace(/\s*\(.*\)$/, '') + (hasYear(p) ? '' : ' ' + p.year); }
  function shortTitle(p) { return p.short || p.title.split(':')[0]; }
  function citation(p) {
    return clean(p.authors) + ' "' + p.title + '." ' + p.venue + (hasYear(p) ? '' : ', ' + p.year) + '.';
  }
  /* citation count for a paper, matched to data/citations.js by simplified title */
  function citedBy(p) {
    var map = (typeof citations !== 'undefined' && citations.perPaper) || {};
    return map[p.title.toLowerCase().replace(/[^a-z0-9]+/g, '')] || 0;
  }
  function countIn(id) { return PUBS.filter(function (p) { return (p.topics || []).indexOf(id) > -1; }).length; }

  /* ── Co-authors ─────────────────────────────────────────────────── */
  var collab = {}, collabList = [];
  PUBS.forEach(function (p, i) {
    authorsOf(p).map(clean).forEach(function (n) {
      if (isMe(n) || /^et al/i.test(n)) return;
      if (!collab[n]) { collab[n] = { name: n, pubs: [], first: i }; collabList.push(collab[n]); }
      collab[n].pubs.push(p);
    });
  });

  /* ── Light / dark ───────────────────────────────────────────────── */
  function initTheme() {
    var btn = $('#theme-btn');
    if (!btn) return;
    function label() { btn.textContent = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'; }
    label();
    btn.addEventListener('click', function () {
      var next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      try { localStorage.setItem('theme', next); } catch (e) {}
      label();
    });
  }

  /* ── Numbers that are counted, not typed ────────────────────────── */
  function initStats() {
    if (!PUBS.length) return;
    var years = PUBS.map(function (p) { return p.year; });
    var values = { papers: PUBS.length, coauthors: collabList.length, lead: (typeof firstAuthorCount === 'number') ? firstAuthorCount : PUBS.filter(isLead).length };
    document.querySelectorAll('[data-stat]').forEach(function (el) {
      var v = values[el.getAttribute('data-stat')];
      if (v != null) el.textContent = v;
    });
    var sum = $('#pub-summary');
    if (sum) sum.textContent = PUBS.length + ' publications between ' + Math.min.apply(null, years) + ' and ' +
      Math.max.apply(null, years) + '. Newest first.';
  }

  /* ── Updates: a feed that scrolls by itself ─────────────────────── */
  function initUpdates() {
    var feed = $('#updates-feed'), box = $('#updates'), toggle = $('#updates-toggle');
    if (!feed || !box) return;
    if (!NEWS.length) { box.hidden = true; return; }

    /* Always newest first, whatever order news.js is written in. "Nov 2026" sorts
       above a bare "2026"; items with the same date keep their order in the file. */
    function stamp(n) {
      var y = /(\d{4})/.exec(n.when || ''), m = /(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/i.exec(n.when || '');
      return (y ? +y[1] * 100 : 0) + (m ? 'janfebmaraprmayjunjulaugsepoctnovdec'.indexOf(m[1].toLowerCase()) / 3 + 1 : 0);
    }
    NEWS = NEWS.map(function (n, i) { return { n: n, i: i, s: stamp(n) }; })
      .sort(function (a, b) { return b.s - a.s || a.i - b.i; })
      .map(function (x) { return x.n; });

    /* The box scrolls only the latest few; the rest are one click away in a timeline. */
    var RECENT = NEWS.slice(0, 6);
    var allBtn = $('#updates-all');
    if (allBtn && NEWS.length > RECENT.length && window.HTMLDialogElement) {
      var years = [];
      NEWS.forEach(function (n) { var y = (/(\d{4})/.exec(n.when || '') || [])[1] || ''; if (years.indexOf(y) === -1) years.push(y); });
      var dlg = document.createElement('dialog');
      dlg.className = 'timeline';
      dlg.setAttribute('aria-label', 'All updates');
      dlg.innerHTML = '<div class="tl-head"><h2>All updates</h2><button class="btn btn-s" type="button" data-close>Close</button></div>' +
        years.map(function (y) {
          return '<h3>' + esc(y) + '</h3><ul>' + items(false, NEWS.filter(function (n) { return (n.when || '').indexOf(y) > -1; })) + '</ul>';
        }).join('');
      document.body.appendChild(dlg);
      allBtn.hidden = false;
      allBtn.addEventListener('click', function () { dlg.showModal(); });
      dlg.addEventListener('click', function (e) {
        if (e.target === dlg || e.target.closest('[data-close]') || e.target.closest('a')) dlg.close();
      });
    }

    function items(hidden, list) {
      return (list || RECENT).map(function (n) {
        var href = n.pub ? '#pub-' + n.pub : n.link;
        var inner = '<span class="up-meta"><span class="up-when">' + esc(n.when || '') + '</span>' +
          '<span class="tag tag-' + esc(n.tag || 'paper') + '">' + esc(TAG_LABEL[n.tag] || n.tag || '') + '</span></span>' +
          '<span class="up-text">' + esc(n.text) + '</span>';
        if (!href) return '<li><div class="up">' + inner + '</div></li>';
        return '<li><a class="up" href="' + esc(href) + '"' + (n.pub ? ' data-pub="' + esc(n.pub) + '"' : '') +
          (isUrl(href) ? ' target="_blank" rel="noopener"' : '') + (hidden ? ' tabindex="-1"' : '') + '>' + inner + '</a></li>';
      }).join('');
    }

    /* With reduced motion, or too few items to fill the box, it is a plain list you scroll yourself. */
    if (reduced() || RECENT.length < 5) {
      feed.classList.add('is-static');
      feed.innerHTML = '<ul>' + items(false) + '</ul>';
      if (toggle) toggle.hidden = true;
      return;
    }
    /* Two copies, moved up by exactly one copy's height, make the loop seamless. */
    feed.innerHTML = '<div class="up-track" style="--dur:' + (RECENT.length * 3.6) + 's">' +
      '<ul>' + items(false) + '</ul><ul aria-hidden="true">' + items(true) + '</ul></div>';
    if (toggle) toggle.addEventListener('click', function () {
      var paused = box.classList.toggle('is-paused');
      toggle.textContent = paused ? 'Play' : 'Pause';
      toggle.setAttribute('aria-pressed', paused);
    });
  }

  /* ── Theme cards ────────────────────────────────────────────────── */
  function initThemes() {
    var el = $('#theme-cards');
    if (!el) return;
    el.innerHTML = THEMES.filter(function (t) { return countIn(t.id); }).map(function (t) {
      var n = countIn(t.id);
      return '<button class="theme" type="button" data-topic="' + esc(t.id) + '" title="' + esc(t.blurb) + '">' +
        '<span class="theme-n">' + n + '</span>' +
        '<span class="theme-name">' + esc(t.label) + '</span>' +
        '<span class="theme-blurb">' + esc(t.blurb) + '</span></button>';
    }).join('');
    el.addEventListener('click', function (e) {
      var b = e.target.closest('[data-topic]');
      if (b) filter('topic', b.getAttribute('data-topic'));
    });
  }

  /* ── Publications ───────────────────────────────────────────────── */
  var state = { q: '', type: null, year: null, topic: null, author: null, lead: false };
  var openIds = {};
  var PER_YEAR = 4, moreYears = {}, yearOpen = {};

  function resetState() {
    state.q = ''; state.type = null; state.year = null; state.topic = null; state.author = null; state.lead = false;
    var q = $('#q'); if (q) q.value = '';
    var l = $('#f-lead'); if (l) l.checked = false;
  }
  function filter(key, value) { resetState(); state[key] = value; renderPubs(); scrollToId('papers'); }

  function matches(p) {
    if (state.type && p.type !== state.type) return false;
    if (state.year && p.year !== state.year) return false;
    if (state.topic && (p.topics || []).indexOf(state.topic) === -1) return false;
    if (state.lead && !isLead(p)) return false;
    if (state.author && authorsOf(p).map(clean).indexOf(state.author) === -1) return false;
    if (state.q) {
      var hay = (p.title + ' ' + p.authors + ' ' + p.venue + ' ' + p.year + ' ' + (p.abstract || '') + ' ' +
        (p.topics || []).map(themeLabel).join(' ')).toLowerCase();
      var terms = state.q.toLowerCase().split(/\s+/).filter(Boolean);
      for (var i = 0; i < terms.length; i++) if (hay.indexOf(terms[i]) === -1) return false;
    }
    return true;
  }

  function chip(key, value, label, on) {
    return '<button class="chip' + (on ? ' is-on' : '') + '" type="button" aria-pressed="' + on + '" data-key="' + key +
      '" data-value="' + esc(value) + '">' + esc(label) + '</button>';
  }

  function renderFilters() {
    var ft = $('#f-type'), fy = $('#f-year'), fp = $('#f-topic');
    if (ft) ft.innerHTML = chip('type', '', 'All', !state.type) + TYPE_ORDER.filter(function (t) {
      return PUBS.some(function (p) { return p.type === t; });
    }).map(function (t) {
      return chip('type', t, TYPE_LABEL[t] + ' ' + PUBS.filter(function (p) { return p.type === t; }).length, state.type === t);
    }).join('');
    if (fy) {
      var years = [];
      PUBS.forEach(function (p) { if (years.indexOf(p.year) === -1) years.push(p.year); });
      years.sort(function (a, b) { return b - a; });
      fy.innerHTML = chip('year', '', 'All', !state.year) + years.map(function (y) {
        return chip('year', y, String(y), state.year === y);
      }).join('');
    }
    if (fp) fp.innerHTML = chip('topic', '', 'All', !state.topic) + THEMES.filter(function (t) { return countIn(t.id); }).map(function (t) {
      return chip('topic', t.id, t.label, state.topic === t.id);
    }).join('');
  }

  function pubHTML(p) {
    var open = !!openIds[p.id];
    var links = [];
    if (isUrl(p.paper))   links.push('<a class="btn btn-s" href="' + esc(p.paper) + '" target="_blank" rel="noopener">Paper</a>');
    if (isUrl(p.arxiv))   links.push('<a class="btn btn-s" href="' + esc(p.arxiv) + '" target="_blank" rel="noopener">arXiv</a>');
    if (isUrl(p.code))    links.push('<a class="btn btn-s" href="' + esc(p.code) + '" target="_blank" rel="noopener">Code</a>');
    if (isUrl(p.project)) links.push('<a class="btn btn-s" href="' + esc(p.project) + '" target="_blank" rel="noopener">Project</a>');
    links.push('<button class="btn btn-s" type="button" data-cite="' + esc(p.id) + '">Copy citation</button>');

    var topics = (p.topics || []).map(function (t) {
      return '<button class="chip chip-s" type="button" data-key="topic" data-value="' + esc(t) + '">' + esc(themeLabel(t)) + '</button>';
    }).join('');
    var kind = p.status === 'under_review' ? 'Under review' : (TYPE_LABEL[p.type] || p.type);

    /* Pictures sit beside the paper. One picture: images/papers/<id>.jpg (or the paper's `image`).
       Several: list them in the paper's `images` and they fade from one to the next.
       Until a file exists, a placeholder shows. */
    var brief = p.idea || p.abstract;                 /* no text yet: no dropdown */
    var pics = (p.images && p.images.length) ? p.images : [p.image || 'images/papers/' + p.id + '.jpg'];
    var picHTML = '<div class="pub-pic' + (pics.length > 1 ? ' is-show' : '') + '"><span>Picture<br>coming soon</span>' +
      pics.map(function (src, i) {
        return '<img src="' + esc(src) + '" alt="' + (i ? '' : 'Figure from ' + esc(shortTitle(p))) + '" loading="lazy" onerror="this.remove()"' +
          (pics.length > 1 ? ' style="animation-duration:' + (pics.length * 3) + 's;animation-delay:' + (i * 3) + 's"' : '') + '>';
      }).join('') + '</div>';

    return '<li class="pub t-' + esc(p.type) + (open ? ' is-open' : '') + '" id="pub-' + esc(p.id) + '">' +
      picHTML +
      '<div class="pub-body">' +
        '<p class="pub-top"><span class="pub-kind">' + esc(kind) + '</span>' +
          '<span class="pub-venue">' + esc(p.venue) + (hasYear(p) ? '' : ' ' + p.year) + '</span>' +
          (citedBy(p) ? '<span class="pub-cited">Cited by ' + citedBy(p) + '</span>' : '') +
          (p.note ? '<span class="pub-note">' + esc(p.note) + '</span>' : '') + '</p>' +
        '<button class="pub-title" type="button" aria-expanded="' + open + '" data-toggle="' + esc(p.id) + '">' + esc(p.title) + '</button>' +
        '<p class="pub-authors">' + authorsHTML(p) + '</p>' +
        '<div class="pub-acts">' + (brief ? '<button class="pub-drop" type="button" aria-expanded="' + open + '" data-toggle="' + esc(p.id) + '">The idea in brief</button>' : '') + links.join('') + '</div>' +
        (brief ? '<div class="pub-more"' + (open ? '' : ' hidden') + '>' +
          '<p>' + esc(brief) + '</p>' +
          (topics ? '<div class="chips">' + topics + '</div>' : '') +
        '</div>' : '') +
      '</div></li>';
  }

  function renderPubs() {
    renderFilters();
    var list = $('#pub-list'), count = $('#pub-count');
    if (!list) return;
    var shown = PUBS.filter(matches);
    var years = [];
    shown.forEach(function (p) { if (years.indexOf(p.year) === -1) years.push(p.year); });
    years.sort(function (a, b) { return b - a; });
    var newest = Math.max.apply(null, PUBS.map(function (p) { return p.year; }));

    list.innerHTML = shown.length ? years.map(function (y) {
      var inYear = shown.filter(function (p) { return p.year === y; });
      /* four per year until asked for more; a search or filter always shows everything it found */
      var searching = state.q || state.type || state.year || state.topic || state.author || state.lead;
      var extra = inYear.length - PER_YEAR;
      var all = searching || moreYears[y] || extra <= 0;
      var more = extra > 0 && !searching
        ? '<button class="btn btn-s more" type="button" data-more="' + y + '" aria-expanded="' + !!moreYears[y] + '">' +
          (moreYears[y] ? 'Show fewer from ' + y : 'Show ' + extra + ' more from ' + y) + '</button>'
        : '';
      /* Each year is a drawer. Only the newest starts open; a search or filter opens every year it finds. */
      var isOpen = searching || (yearOpen[y] != null ? yearOpen[y] : y === newest);
      var peek = inYear.slice(0, 4).map(function (p) { return esc(shortTitle(p)); }).join(' · ') + (inYear.length > 4 ? ' · …' : '');
      return '<section class="yr' + (isOpen ? ' is-open' : '') + '">' +
        '<h3 class="yr-h"><button class="yr-head" type="button" data-yr="' + y + '" aria-expanded="' + isOpen + '">' +
          '<span class="yr-num">' + y + '</span>' +
          '<span class="yr-meta">' + inYear.length + (inYear.length === 1 ? ' paper' : ' papers') + '</span>' +
          '<span class="yr-peek">' + peek + '</span>' +
          '<span class="yr-chev" aria-hidden="true"></span>' +
        '</button></h3>' +
        '<div class="yr-body"' + (isOpen ? '' : ' hidden') + '>' +
          '<ol class="pubs">' + (all ? inYear : inYear.slice(0, PER_YEAR)).map(pubHTML).join('') + '</ol>' + more +
        '</div></section>';
    }).join('') : '<p class="empty">Nothing matches those filters.</p>';

    var filtered = state.q || state.type || state.year || state.topic || state.author || state.lead;
    if (count) count.innerHTML = filtered
      ? 'Showing <b>' + shown.length + '</b> of ' + PUBS.length + (state.author ? ' · with ' + esc(state.author) : '') +
        ' <button class="inline" type="button" id="pub-reset">Clear filters</button>'
      : '';
  }

  function focusPub(id) {
    resetState();
    openIds[id] = true;
    var target = PUBS.filter(function (x) { return x.id === id; })[0];
    if (target) { moreYears[target.year] = true; yearOpen[target.year] = true; }   /* not behind "show more" or a closed year */
    renderPubs();
    var el = document.getElementById('pub-' + id);
    if (!el) return;
    scrollToEl(el);
    el.classList.add('is-flash');
    setTimeout(function () { el.classList.remove('is-flash'); }, 1800);
  }

  function copyText(text, btn) {
    var original = btn.textContent;
    function done() { btn.textContent = 'Copied ✓'; setTimeout(function () { btn.textContent = original; }, 1400); }
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); done(); } catch (e) {}
      document.body.removeChild(ta);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback);
    else fallback();
  }

  function initPubs() {
    var section = $('#papers');
    if (!section || !$('#pub-list')) return;
    renderPubs();

    var q = $('#q');
    if (q) q.addEventListener('input', function () { state.q = q.value.trim(); renderPubs(); });
    var lead = $('#f-lead');
    if (lead) lead.addEventListener('change', function () { state.lead = lead.checked; renderPubs(); });

    section.addEventListener('click', function (e) {
      var b;
      if ((b = e.target.closest('[data-toggle]'))) {
        var id = b.getAttribute('data-toggle');
        openIds[id] = !openIds[id];
        var li = b.closest('.pub');
        if (!$('.pub-more', li)) return;
        li.classList.toggle('is-open', openIds[id]);
        li.querySelectorAll('[data-toggle]').forEach(function (t) { t.setAttribute('aria-expanded', openIds[id]); });
        $('.pub-more', li).hidden = !openIds[id];
        return;
      }
      if ((b = e.target.closest('[data-key]'))) {
        var key = b.getAttribute('data-key'), v = b.getAttribute('data-value');
        state[key] = v === '' ? null : (key === 'year' ? parseInt(v, 10) : v);
        renderPubs();
        if (b.closest('.pub')) scrollToId('papers');
        return;
      }
      if ((b = e.target.closest('[data-cite]'))) {
        var cid = b.getAttribute('data-cite');
        var p = PUBS.filter(function (x) { return x.id === cid; })[0];
        if (p) copyText(citation(p), b);
        return;
      }
      if ((b = e.target.closest('[data-yr]'))) {
        var yy = +b.getAttribute('data-yr'), sec = b.closest('.yr'), nowOpen = !sec.classList.contains('is-open');
        yearOpen[yy] = nowOpen;
        sec.classList.toggle('is-open', nowOpen);
        b.setAttribute('aria-expanded', nowOpen);
        $('.yr-body', sec).hidden = !nowOpen;
        return;
      }
      if ((b = e.target.closest('[data-more]'))) {
        var yr = b.getAttribute('data-more');
        moreYears[yr] = !moreYears[yr];
        renderPubs();
        return;
      }
      if (e.target.closest('#pub-reset')) { resetState(); renderPubs(); }
    });

    /* any link elsewhere on the page that points at a paper opens it in the list */
    document.addEventListener('click', function (e) {
      var a = e.target.closest('a[data-pub]');
      if (!a) return;
      e.preventDefault();
      focusPub(a.getAttribute('data-pub'));
    });
  }

  /* ── Selected work: the papers marked selected: true ────────────── */
  function initSelected() {
    var el = $('#selected');
    if (!el) return;
    var items = PUBS.filter(function (p) { return p.selected; });
    if (!items.length) { el.closest('.sel').hidden = true; return; }
    el.innerHTML = items.map(function (p) {
      var links = [];
      if (isUrl(p.paper))   links.push('<a class="btn btn-s" href="' + esc(p.paper) + '" target="_blank" rel="noopener">Paper</a>');
      if (isUrl(p.arxiv))   links.push('<a class="btn btn-s" href="' + esc(p.arxiv) + '" target="_blank" rel="noopener">arXiv</a>');
      if (isUrl(p.code))    links.push('<a class="btn btn-s" href="' + esc(p.code) + '" target="_blank" rel="noopener">Code</a>');
      if (isUrl(p.project)) links.push('<a class="btn btn-s" href="' + esc(p.project) + '" target="_blank" rel="noopener">Project</a>');
      links.push('<a class="btn btn-s" href="#pub-' + esc(p.id) + '" data-pub="' + esc(p.id) + '">Details</a>');
      var pic = (p.images && p.images[0]) || p.image || 'images/papers/' + p.id + '.jpg';
      return '<article class="sel-card t-' + esc(p.type) + '">' +
        '<div class="pub-pic"><span>Teaser figure<br>coming soon</span><img src="' + esc(pic) + '" alt="Figure from ' + esc(shortTitle(p)) + '" loading="lazy" onerror="this.remove()"></div>' +
        '<p class="sel-venue">' + esc(p.venue) + (hasYear(p) ? '' : ' ' + p.year) + '</p>' +
        '<h4>' + esc(p.title) + '</h4>' +
        '<p class="pub-authors">' + authorsHTML(p) + '</p>' +
        (p.idea || p.abstract ? '<p class="sel-idea">' + esc(p.idea || p.abstract) + '</p>' : '') +
        '<div class="pub-acts">' + links.join('') + '</div></article>';
    }).join('');
  }

  /* ── Mentor and mentee boxes, from data/people.js ───────────────── */
  function initPeople() {
    var P = (typeof people !== 'undefined') ? people : {};
    var COLORS = ['f1', 'f2', 'f3', 'f4', 'f5', 'f6'];
    function initials(name) {
      var w = name.replace(/^(prof|dr|mr|ms|mrs)\.?\s+/i, '').split(/\s+/);
      return ((w[0] || '')[0] || '') + ((w[w.length - 1] || '')[0] || '');
    }
    function where(url) {
      return /linkedin\./i.test(url) ? 'LinkedIn' : /scholar\.google/i.test(url) ? 'Google Scholar' : /github\./i.test(url) ? 'GitHub' : 'Profile';
    }
    function box(p, i) {
      var face = '<span class="face ' + COLORS[i % COLORS.length] + '" aria-hidden="true">' + esc(initials(p.name).toUpperCase()) + '</span>';
      var pic = p.photo
        ? '<span class="pic">' + face + '<img src="' + esc(p.photo) + '" alt="' + esc(p.name) + '" loading="lazy" onerror="this.remove()"></span>'
        : '<span class="pic">' + face + '</span>';
      var name = isUrl(p.link)
        ? '<a class="pname" href="' + esc(p.link) + '" target="_blank" rel="noopener">' + esc(p.name) + '</a>'
        : '<span class="pname">' + esc(p.name) + '</span>';
      return '<li class="pcard"><div class="polaroid">' + pic + '<div>' + name +
        (p.role ? '<span class="prole">' + esc(p.role) + '</span>' : '') +
        '</div></div></li>';
    }
    [['mentors', P.mentors], ['mentees', P.mentees]].forEach(function (g) {
      var el = document.getElementById(g[0]);
      if (el) { el.innerHTML = (g[1] || []).map(box).join(''); slideLine(el); }
    });

    /* Each group stays on ONE line however many people it holds. When they do not all fit,
       the line can be swiped or stepped with the arrows, and drifts along by itself. */
    function slideLine(el) {
      function overflowing() { return el.scrollWidth > el.clientWidth + 8; }
      var nav = document.createElement('p');
      nav.className = 'line-nav';
      nav.innerHTML = '<button class="btn btn-s" type="button" data-dir="-1" aria-label="Earlier people">←</button>' +
        '<span class="line-count">' + el.children.length + ' people · swipe or use the arrows</span>' +
        '<button class="btn btn-s" type="button" data-dir="1" aria-label="More people">→</button>';
      el.insertAdjacentElement('afterend', nav);
      function step() { var c = el.children[0]; return c ? (c.offsetWidth + 20) * 2 : 240; }
      function go(dir) {
        var end = el.scrollLeft + el.clientWidth >= el.scrollWidth - 6;
        if (dir > 0 && end) el.scrollTo({ left: 0, behavior: reduced() ? 'auto' : 'smooth' });
        else el.scrollBy({ left: dir * step(), behavior: reduced() ? 'auto' : 'smooth' });
      }
      nav.addEventListener('click', function (e) { var b = e.target.closest('[data-dir]'); if (b) go(+b.getAttribute('data-dir')); });
      var paused = false;
      [el, nav].forEach(function (x) {
        x.addEventListener('pointerenter', function () { paused = true; });
        x.addEventListener('pointerleave', function () { paused = false; });
        x.addEventListener('focusin', function () { paused = true; });
        x.addEventListener('focusout', function () { paused = false; });
      });
      el.addEventListener('touchstart', function () { paused = true; }, { passive: true });
      function refresh() { var on = overflowing(); nav.hidden = !on; el.classList.toggle('is-slide', on); }
      refresh();
      window.addEventListener('resize', refresh);
      if (!reduced()) setInterval(function () { if (!paused && overflowing() && !document.hidden) go(1); }, 3200);
    }
  }

  /* ── Scrolling, nav highlight, small things ─────────────────────── */
  function scrollToEl(el) {
    var nav = $('.nav');
    var top = el.getBoundingClientRect().top + window.scrollY - (nav ? nav.offsetHeight : 0) - 18;
    window.scrollTo({ top: top, behavior: reduced() ? 'auto' : 'smooth' });
  }
  function scrollToId(id) { var el = document.getElementById(id); if (el) scrollToEl(el); }

  function initNav() {
    var links = Array.prototype.slice.call(document.querySelectorAll('.nav nav a'));
    if (!links.length || !('IntersectionObserver' in window)) return;
    var byId = {};
    links.forEach(function (a) { byId[a.getAttribute('href').slice(1)] = a; });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        links.forEach(function (a) { a.classList.remove('is-here'); });
        if (byId[en.target.id]) byId[en.target.id].classList.add('is-here');
      });
    }, { rootMargin: '-40% 0px -55% 0px' });
    Object.keys(byId).forEach(function (id) { var s = document.getElementById(id); if (s) io.observe(s); });
  }

  function initCopyEmail() {
    var b = $('#copy-email');
    if (b) b.addEventListener('click', function () { copyText(b.getAttribute('data-email'), b); });
  }

  /* What board.js needs from here */
  window.UA = {
    pubs: PUBS, themes: THEMES, collabList: collabList,
    shortTitle: shortTitle, shortVenue: shortVenue, focusPub: focusPub, filter: filter
  };

  document.addEventListener('DOMContentLoaded', function () {
    initTheme();
    initStats();
    initUpdates();
    initThemes();
    initPubs();
    initSelected();
    initPeople();
    initNav();
    initCopyEmail();
  });
})();
