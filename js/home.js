/* home.js — news list, citation sparkline, and people lists. */
(function () {
  'use strict';
  var esc = U.esc;

  /* ── news ─────────────────────────────────────── */
  var EMOJI = { paper: '📄', career: '🚀', service: '🤝', award: '🥇' };
  var MON = { Jan: 1, Feb: 2, Mar: 3, Apr: 4, May: 5, Jun: 6, Jul: 7, Aug: 8, Sep: 9, Oct: 10, Nov: 11, Dec: 12 };
  function stamp(w) { var m = String(w).match(/([A-Z][a-z]{2})\w*\s+(\d{4})/); return m ? +m[2] * 12 + (MON[m[1]] || 0) : 0; }
  var items = news.slice().sort(function (a, b) { return stamp(b.when) - stamp(a.when); });
  var list = document.getElementById('news-list'), allBtn = document.getElementById('news-all'), SHOW = 6, open = false;
  function newsHTML(n) {
    var em = /oral/i.test(n.text) ? '🏆' : (EMOJI[n.tag] || '•');
    var text = esc(n.text).replace(/\b(EMNLP|ICONIP|ICPR|ICME|CBMS|ICDAR|IJCNLP-AACL|CVPR)( \d{4})?/g, function (m, v, y) { return '<span class="chip v-' + v.toLowerCase().replace(/^ijcnlp-/, '') + '">' + v + (y ? "'" + y.trim().slice(2) : '') + '</span>'; });
    var href = n.pub ? 'publications.html#' + n.pub : n.link && n.link.charAt(0) === '#' ? (n.link === '#journey' ? '#career' : n.link) : n.link;
    if (href) text += ' <a href="' + esc(href) + '"' + (/^http/.test(href) ? ' target="_blank" rel="noopener"' : '') + '>→</a>';
    return '<li><time>' + esc(n.when) + '</time><span class="em" aria-hidden="true">' + em + '</span><span>' + text + '</span></li>';
  }
  /* rolling: the list scrolls up on its own (twice over, so it loops seamlessly); hover pauses it.
     "see all" stops the roll and shows every item; reduced-motion gets the plain list. */
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var roll = document.createElement('div'); roll.className = 'news-roll';
  list.parentNode.insertBefore(roll, list); roll.appendChild(list);
  function renderNews() {
    var rolling = !open && !still && items.length > SHOW;
    var html = (open || rolling ? items : items.slice(0, SHOW)).map(newsHTML).join('');
    if (rolling) html += items.map(newsHTML).join('').replace(/<li>/g, '<li aria-hidden="true">');
    list.innerHTML = html;
    roll.classList.toggle('on', rolling);
    list.style.animationDuration = items.length * 3.2 + 's';
    allBtn.textContent = open ? (still ? 'show fewer' : 'roll again') : 'see all (' + items.length + ')';
    allBtn.hidden = items.length <= SHOW;
  }
  allBtn.addEventListener('click', function () { open = !open; renderNews(); });
  renderNews();

  /* ── citation sparkline ───────────────────────── */
  (function () {
    var C = typeof citations !== 'undefined' ? citations : null, box = document.getElementById('cites');
    if (!C || !C.perYear) return;
    var ys = Object.keys(C.perYear).map(Number).sort(), run = 0;
    var pts = ys.map(function (y) { run += +C.perYear[y] || 0; return { y: y, t: run }; });
    var W = 200, H = 46, max = pts[pts.length - 1].t || 1;
    function X(i) { return pts.length < 2 ? W / 2 : 8 + (W - 16) * i / (pts.length - 1); }
    function Y(v) { return H - 12 - (H - 18) * v / max; }
    var d = pts.map(function (p, i) { return (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(p.t).toFixed(1); }).join(' ');
    var svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Citations added up by year: ' + pts.map(function (p) { return p.y + ' ' + p.t; }).join(', ') + '">' +
      '<path class="ar" d="' + d + ' L' + X(pts.length - 1).toFixed(1) + ' ' + (H - 12) + ' L' + X(0).toFixed(1) + ' ' + (H - 12) + ' Z"/>' +
      '<path class="ln" d="' + d + '"/>' +
      pts.map(function (p, i) { return '<circle cx="' + X(i).toFixed(1) + '" cy="' + Y(p.t).toFixed(1) + '" r="3"/><text x="' + X(i).toFixed(1) + '" y="' + H + '" text-anchor="middle">' + p.y + '</text>'; }).join('') + '</svg>';
    box.innerHTML = '<div class="row"><span><b>' + (C.total != null ? C.total : run) + '</b>citations</span><span><b>' + C.hIndex + '</b>h-index</span></div>' + svg +
      '<div style="margin-top:2px;font-size:.72rem">Google Scholar · ' + esc(C.asOf || '') + '</div>';
    box.hidden = false;
  })();

  /* ── people ───────────────────────────────────── */
  function initials(n) { return n.replace(/^(Prof|Dr)\.\s*/, '').split(/\s+/).map(function (w) { return w[0]; }).slice(0, 2).join(''); }
  ['mentors', 'mentees'].forEach(function (k) {
    var el = document.getElementById(k); if (!el || typeof people === 'undefined') return;
    el.innerHTML = (people[k] || []).map(function (p) {
      var name = p.link ? '<a href="' + esc(p.link) + '" target="_blank" rel="noopener">' + esc(p.name) + '</a>' : esc(p.name);
      return '<li><span class="av">' + (p.photo ? '<img src="' + esc(p.photo) + '" alt="">' : esc(initials(p.name))) + '</span><div><b>' + name + '</b><span>' + esc(p.role) + '</span></div></li>';
    }).join('');
  });

})();
