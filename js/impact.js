/* impact.js — the citation counters and the "accumulated year by year" chart,
   both computed from data/citations.js. */
(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', function () {
    var sec = document.getElementById('impact');
    var C = (typeof citations !== 'undefined') ? citations : null;
    /* one setting, scholarId, turns on the Scholar button and the source link */
    var scholarUrl = C && C.scholarId ? 'https://scholar.google.com/citations?user=' + encodeURIComponent(C.scholarId) : null;
    var scholarBtn = document.getElementById('scholar-link');
    if (scholarUrl && scholarBtn) { scholarBtn.href = scholarUrl; scholarBtn.hidden = false; }
    if (scholarUrl && !C.sourceUrl) C.sourceUrl = scholarUrl;
    var miniSrc = document.getElementById('mini-src');
    if (miniSrc && C && C.sourceUrl) { miniSrc.href = C.sourceUrl; miniSrc.hidden = false; }
    if (!sec) return;
    var years = C && C.perYear ? Object.keys(C.perYear).map(Number).sort() : [];
    if (!years.length) { sec.hidden = true; return; }

    var reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var rows = [], run = 0;
    years.forEach(function (y) { var n = +C.perYear[y] || 0; rows.push({ year: y, add: n, before: run, total: run + n }); run += n; });
    var last = rows[rows.length - 1];
    var values = { total: C.total != null ? C.total : run, h: C.hIndex, i10: C.i10Index, latest: last.add };

    /* ── text around the numbers ──────────────────────────────────── */
    var sub = document.getElementById('impact-sub');
    if (sub) {
      var src = C.sourceUrl ? '<a href="' + C.sourceUrl + '" target="_blank" rel="noopener">' + C.source + '</a>' : (C.source || '');
      sub.innerHTML = 'How often the work has been cited' + (src ? ', from ' + src : '') + (C.asOf ? ', as of ' + C.asOf : '') + '.';
    }
    var latestLabel = document.getElementById('latest-label');
    if (latestLabel) latestLabel.textContent = 'new in ' + last.year;
    if (C.sample) {
      var flag = document.createElement('p');
      flag.className = 'sample';
      flag.textContent = 'Sample numbers — not real yet';
      (sec.querySelector('.impact') || sec).appendChild(flag);
    }
    sec.querySelectorAll('[data-count]').forEach(function (el) {
      var v = values[el.getAttribute('data-count')];
      if (v == null) { (el.closest('.counter') || el.parentNode).hidden = true; return; }
      el._to = v; el.textContent = reduced ? v : 0;
    });

    /* ── chart: one stacked bar per year (earlier years + new that year) ── */
    var host = document.getElementById('growth-chart');
    var W = 340, H = 150, L = 28, R = 6, T = 36, B = 24;
    var max = last.total || 1;
    var step = Math.pow(10, Math.floor(Math.log10(max)));
    step = max / step >= 5 ? step : max / step >= 2 ? step / 2 : step / 5;
    step = Math.max(1, step);
    var top = Math.ceil(max / step) * step;
    function y(v) { return T + (H - T - B) * (1 - v / top); }
    var band = (W - L - R) / rows.length, bw = Math.min(84, band * 0.5);

    var svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Cumulative citations per year. ' +
      rows.map(function (r) { return r.year + ': ' + r.total + ' total, ' + r.add + ' new'; }).join('; ') + '.">';
    for (var v = 0; v <= top + 0.001; v += step) {
      svg += '<line class="' + (v === 0 ? 'g-base' : 'g-grid') + '" x1="' + L + '" x2="' + (W - R) + '" y1="' + y(v) + '" y2="' + y(v) + '"/>' +
        '<text class="g-tick" x="' + (L - 8) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + v + '</text>';
    }
    rows.forEach(function (r, i) {
      var cx = L + band * (i + 0.5), x = cx - bw / 2, gap = r.before && r.add ? 2 : 0;
      var yOld = y(r.before), yTop = y(r.total), rr = Math.min(4, (yOld - yTop) / 2);
      svg += '<g class="g-bar" tabindex="0" data-i="' + i + '" style="--d:' + (i * 0.12) + 's">' +
        '<rect class="g-hit" x="' + (cx - band / 2 + 4) + '" y="' + T + '" width="' + (band - 8) + '" height="' + (H - T - B) + '"/>' +
        (r.before ? '<rect class="g-old" style="transition-delay:' + (i * 0.12) + 's" x="' + x + '" y="' + yOld + '" width="' + bw + '" height="' + (y(0) - yOld) + '"/>' : '') +
        (r.add ? '<path class="g-new" style="transition-delay:' + (i * 0.12 + 0.15) + 's" d="M' + x + ' ' + (yOld - gap) + ' V' + (yTop + rr) + ' Q' + x + ' ' + yTop + ' ' + (x + rr) + ' ' + yTop +
          ' H' + (x + bw - rr) + ' Q' + (x + bw) + ' ' + yTop + ' ' + (x + bw) + ' ' + (yTop + rr) + ' V' + (yOld - gap) + ' Z"/>' : '') +
        '<text class="g-total" x="' + cx + '" y="' + (yTop - 17) + '" text-anchor="middle">' + r.total + '</text>' +
        '<text class="g-plus" x="' + cx + '" y="' + (yTop - 5) + '" text-anchor="middle">+' + r.add + '</text>' +
        '<text class="g-year" x="' + cx + '" y="' + (H - B + 17) + '" text-anchor="middle">' + r.year + '</text>' +
        '</g>';
    });
    host.innerHTML = svg + '</svg><div class="tip" hidden></div>';

    var table = document.getElementById('growth-table');
    if (table) table.innerHTML = '<table><thead><tr><th>Year</th><th>New that year</th><th>Total so far</th></tr></thead><tbody>' +
      rows.map(function (r) { return '<tr><td>' + r.year + '</td><td>+' + r.add + '</td><td>' + r.total + '</td></tr>'; }).join('') + '</tbody></table>';

    /* hover / focus tooltip */
    var tip = host.querySelector('.tip'), fig = host.closest('.growth');
    function show(g) {
      var r = rows[+g.getAttribute('data-i')], box = g.querySelector('.g-hit').getBoundingClientRect(), f = fig.getBoundingClientRect();
      tip.innerHTML = '<b>' + r.year + '</b> · ' + r.total + ' citations so far<br>+' + r.add + ' new that year' + (r.before ? ', ' + r.before + ' from earlier' : '');
      tip.style.left = (box.left + box.width / 2 - f.left) + 'px';
      tip.style.top = (box.top - f.top + 6) + 'px';
      tip.hidden = false;
    }
    host.addEventListener('pointerover', function (e) { var g = e.target.closest('.g-bar'); if (g) show(g); });
    host.addEventListener('pointerleave', function () { tip.hidden = true; });
    host.addEventListener('focusin', function (e) { var g = e.target.closest('.g-bar'); if (g) show(g); });
    host.addEventListener('focusout', function () { tip.hidden = true; });

    /* count up and grow the bars when the section scrolls into view */
    function play() {
      fig.classList.add('is-in');
      if (reduced) return;
      var t0 = performance.now();
      (function tick(t) {
        var k = Math.min(1, (t - t0) / 1100), e = 1 - Math.pow(1 - k, 3);
        sec.querySelectorAll('[data-count]').forEach(function (el) { if (el._to != null) el.textContent = Math.round(el._to * e); });
        if (k < 1) requestAnimationFrame(tick);
      })(t0);
    }
    if (reduced || !('IntersectionObserver' in window) || /still/.test(location.hash)) {
      sec.querySelectorAll('[data-count]').forEach(function (el) { if (el._to != null) el.textContent = el._to; });
      fig.classList.add('is-in');
    } else {
      var io = new IntersectionObserver(function (en) {
        if (en[0].isIntersecting) { io.disconnect(); play(); }
      }, { threshold: 0.35 });
      io.observe(sec.querySelector('.impact') || sec);
    }
  });
})();
