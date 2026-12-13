/* odd.js — the parts of the home page that make it mine:
   a rotating research question, a live "am I free?" line from my calendar, and stamped paper cards. */
(function () {
  'use strict';
  var esc = U.esc, still = false;   /* animations always run */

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

  /* ── my available hours (from data/availability.js), and whether I'm free in them right now ── */
  var st = document.getElementById('status'), A = window.availability;
  if (st) {
    var GST = 4 * 36e5, blocks = (A && A.work && A.work.blocks) || [[8, 16], [19, 23]];
    var busy = ((A && A.busy) || []).map(function (b) { return [Date.parse(b[0]), Date.parse(b[1])]; });
    function hh(h) { return ('0' + h).slice(-2) + ':00'; }
    function draw() {
      var now = Date.now(), d = new Date(now + GST), m = d.getUTCHours() * 60 + d.getUTCMinutes();
      var inHours = blocks.some(function (b) { return m >= b[0] * 60 && m < b[1] * 60; });
      var meeting = busy.some(function (b) { return now >= b[0] && now < b[1]; });
      var state = !inHours ? 'off' : meeting ? 'busy' : 'free';
      st.className = 'status s-' + state;
      st.innerHTML = '<i class="dot" aria-hidden="true"></i><span><b>Available hours</b> ' +
        blocks.map(function (b) { return hh(b[0]) + '–' + hh(b[1]); }).join(' · ') + ' · Abu Dhabi time (GMT+4)</span>' +
        (state === 'free' ? '<span class="now">free now</span>' : state === 'busy' ? '<span class="now">in a meeting now</span>' : '');
    }
    /* my calendar right now: live Google busy times from my booking script, plus Outlook from the file */
    var LIVE = 'https://script.google.com/macros/s/AKfycbyhTbA4xcbNmQgU43LF56i_62m0CA785yyGt5xHnZtmA4tkCG4sROFdz7CVWNYegF7e/exec?busy=1';
    function parse(list) { return (list || []).map(function (b) { return [Date.parse(b[0]), Date.parse(b[1])]; }); }
    function live() {
      fetch(LIVE).then(function (r) { return r.json(); }).then(function (d) {
        if (!d || !d.busy) return;
        busy = parse(d.busy).concat(A && A.outlook ? parse(A.outlook) : busy);
        draw();
      }).catch(function () {});
    }
    draw(); live(); setInterval(draw, 60000); setInterval(live, 5 * 60000);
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

/* awards roll up slowly in their box (looping); hover or focus pauses */
(function () {
  var ul = document.querySelector('#awards .awards');
  if (!ul) return;
  var n = ul.children.length;
  ul.insertAdjacentHTML('beforeend', ul.innerHTML.replace(/<li>/g, '<li aria-hidden="true">'));
  var win = document.createElement('div'); win.className = 'aw-roll';
  ul.parentNode.insertBefore(win, ul); win.appendChild(ul);
  ul.style.animationDuration = n * 3 + 's';
})();
