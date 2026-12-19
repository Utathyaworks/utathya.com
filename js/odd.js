/* odd.js — the parts of the home page that make it mine:
   a rotating research question, a live "am I free?" line from my calendar, and stamped paper cards. */
(function () {
  'use strict';
  var esc = U.esc, still = false;   /* animations always run */

  /* ── the question I keep asking ───────────────── */
  /* Short, one-line questions: open research questions I want to work on (not only what I've
     already published), mixed with a few my papers have started on. Every one fits on one line;
     fit() shrinks the text a little on narrow screens instead of wrapping. */
  var Q = ['Can <b>RL</b> Reward a Model for Seeing, Not Guessing?',
           'Can <b>Post-Training</b> Make a Small Model Reason Like a Big One?',
           'How <b>Small</b> Can a Multimodal Model Be and Still See Well?',
           'Which <b>Layers</b> Change When RL Teaches a Model to Reason?',
           'Can We Read a Model’s <b>Activations</b> to Know It Is Guessing?',
           'Can a <b>Small Multimodal Model</b> Run on a Phone in a Clinic?',
           'What Should a <b>Reward</b> Look Like for Images and Sound?',
           'Can a Multimodal Model Learn to Say <b>“I Don’t Know”</b>?',
           'Can <b>Post-Training</b> Fix What Pre-Training Got Wrong?',
           'Does Better <b>Reasoning</b> Mean Fewer Hallucinations?',
           'Can a Model Show <b>Where</b> in the Image Its Answer Comes From?',
           'Can a Model Tell <b>When</b> Something Happened in a Sound?',
           'Can a Model Know When a Scan Is <b>Beyond It</b>?',
           'Can One Model Read <b>Scans, Notes and Speech</b> Together?',
           'Can Hospitals Train Together <b>Without Sharing</b> Data?',
           'Can AI Tutor a Student <b>Without Giving Away</b> the Answer?',
           'Can AI Serve <b>Low-Resource Languages</b> Equally Well?',
           'Can We Tell a <b>Fake Voice</b> From a Real One?'];
  var q = document.getElementById('q'), qi = 0;
  function fit() {                                   /* keep the question on one line */
    var box = q.parentNode; q.style.fontSize = ''; box.classList.remove('wrap');
    for (var f = 1; box.scrollWidth > box.clientWidth + 1 && f > .8; f -= .05) q.style.fontSize = f.toFixed(2) + 'em';
    if (box.scrollWidth > box.clientWidth + 1) box.classList.add('wrap');      /* phones: two lines rather than tiny text */
  }
  if (q) {
    q.innerHTML = Q[0]; fit();
    addEventListener('resize', fit);
    if (!still) setInterval(function () {
      q.classList.add('out');
      setTimeout(function () { qi = (qi + 1) % Q.length; q.innerHTML = Q[qi]; fit(); q.classList.remove('out'); }, 450);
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
        (state === 'free' ? '<span class="now">Free Now</span>' : state === 'busy' ? '<span class="now">In a Meeting Now</span>' : '<span class="now">Not Available Now</span>');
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
    /* my name stands out in the author list; * = equal contribution */
    function authors(a) {
      return esc(a || '').split(/,\s*/).map(function (n) {
        return /^Aich U\.?\*?$/.test(n) ? '<b class="me">' + n.replace(/^Aich U\./, 'Utathya Aich') + '</b>' : n;
      }).join(', ') + (/\*/.test(a || '') ? ' <i class="eq">* equal contribution</i>' : '');
    }
    box.innerHTML = picks.map(function (p, i) {
      var name = p.short || p.title.split(':')[0];
      var rest = p.short && p.title.indexOf(p.short) === 0 ? p.title.slice(p.short.length).trim() : p.title.indexOf(':') > 0 ? p.title.slice(p.title.indexOf(':') + 1).trim() : '';
      var venue = p.venue.replace(/\s*\(.*\)/, '').replace(/\s*\d{4}/, '');
      var oral = /oral/i.test(p.venue), href = p.project || p.arxiv || p.paper || 'publications.html#' + p.id;
      var col = COL[(p.topics || []).filter(function (t) { return COL[t]; })[0]] || 'var(--accent)';
      return '<a class="pick" style="--pc:' + col + ';--tilt:' + (i % 2 ? 3 : -4) + 'deg" href="' + esc(href) + '" target="_blank" rel="noopener">' +
        '<span class="stamp' + (oral ? ' oral' : '') + '">' + esc(venue) + ' ’' + String(p.year).slice(2) + (oral ? '<b>oral</b>' : '') + '</span>' +
        '<strong>' + esc(name) + '</strong>' + (rest && rest !== name ? '<em>' + esc(rest) + '</em>' : '') +
        '<span class="pick-au">' + authors(p.authors) + '</span>' +
        '<span class="pick-ab">' + esc(p.abstract || p.highlight || '') + '</span>' +
        '<span class="kind k-' + (p.type === 'journal' ? 'jour' : 'conf') + '">' + (p.type === 'journal' ? 'Journal' : 'Conference') + '</span></a>';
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
