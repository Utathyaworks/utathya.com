/* odd.js — the parts of the home page that make it mine:
   a rotating research question, a live "am I free?" line from my calendar, and stamped paper cards. */
(function () {
  'use strict';
  var esc = U.esc, still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ── the question I keep asking ───────────────── */
  var Q = ['can a model tell <b>when</b> something happened in a sound?',
           'can a model notice when it is <b>making things up</b>?',
           'can a model <b>point to the evidence</b> behind its answer?',
           'how far can we get with <b>very few labels</b>?'];
  var q = document.getElementById('q'), qi = 0;
  if (q) {
    q.innerHTML = Q[0];
    if (!still) setInterval(function () {
      q.classList.add('out');
      setTimeout(function () { qi = (qi + 1) % Q.length; q.innerHTML = Q[qi]; q.classList.remove('out'); }, 450);
    }, 4200);
  }

  /* ── live status from data/availability.js (Abu Dhabi time) ── */
  var st = document.getElementById('status'), A = window.availability;
  if (st && A) {
    var GST = 4 * 36e5;
    var blocks = (A.work && A.work.blocks) || [[8, 16], [19, 23]];
    var busy = (A.busy || []).map(function (b) { return [Date.parse(b[0]), Date.parse(b[1])]; });
    function mins(t) { var d = new Date(t + GST); return d.getUTCHours() * 60 + d.getUTCMinutes(); }
    function inBlock(t, len) { var m = mins(t); return blocks.some(function (b) { return m >= b[0] * 60 && m + len <= b[1] * 60; }); }
    function isBusy(t, len) { return busy.some(function (b) { return t < b[1] && t + len * 6e4 > b[0]; }); }
    function hm(t) { var d = new Date(t + GST); return ('0' + d.getUTCHours()).slice(-2) + ':' + ('0' + d.getUTCMinutes()).slice(-2); }
    function draw() {
      var now = Date.now(), state, text;
      if (isBusy(now, 1)) { state = 'busy'; text = 'In a meeting right now'; }
      else if (inBlock(now, 1)) { state = 'free'; text = 'Free right now'; }
      else { state = 'off'; text = 'Off for now'; }
      st.className = 'status s-' + state;
      st.innerHTML = '<i class="dot" aria-hidden="true"></i><span>' + text + ' · ' + hm(now) + ' in Abu Dhabi</span>';
    }
    draw(); setInterval(draw, 60000);
  }

  /* ── selected papers as stamped cards ─────────── */
  var box = document.getElementById('picks');
  if (box && typeof publications !== 'undefined') {
    var COL = { multimodal: 'var(--c1)', language: 'var(--c2)', document: 'var(--c3)', clinical: 'var(--c4)' };
    var picks = publications.filter(function (p) { return p.selected; }).sort(function (a, b) { return b.year - a.year; });
    box.innerHTML = picks.map(function (p, i) {
      var name = p.short || p.title.split(':')[0];
      var rest = p.short && p.title.indexOf(p.short) === 0 ? p.title.slice(p.short.length).trim() : p.title.indexOf(':') > 0 ? p.title.slice(p.title.indexOf(':') + 1).trim() : '';
      var venue = p.venue.replace(/\s*\(.*\)/, '').replace('Knowledge-Based Systems', 'KBS').replace(/\s*\d{4}/, '');
      var oral = /oral/i.test(p.venue), href = p.project || p.arxiv || p.paper || 'publications.html#' + p.id;
      var col = COL[(p.topics || []).filter(function (t) { return COL[t]; })[0]] || 'var(--accent)';
      return '<a class="pick" style="--pc:' + col + ';--tilt:' + (i % 2 ? 3 : -4) + 'deg" href="' + esc(href) + '" target="_blank" rel="noopener">' +
        '<span class="stamp' + (oral ? ' oral' : '') + '">' + esc(venue) + ' ’' + String(p.year).slice(2) + (oral ? '<b>oral</b>' : '') + '</span>' +
        '<strong>' + esc(name) + '</strong>' + (rest && rest !== name ? '<em>' + esc(rest) + '</em>' : '') +
        '<span class="pick-ab">' + esc(p.abstract || p.highlight || '') + '</span></a>';
    }).join('');
  }
})();
