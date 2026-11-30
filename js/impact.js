/* impact.js — the small citations graph under the photo: three numbers and a
   line of citations accumulated year by year, from data/citations.js. */
(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', function () {
    var box = document.getElementById('impact');
    var C = (typeof citations !== 'undefined') ? citations : null;

    /* one setting, scholarId, turns on the Scholar links */
    var scholarUrl = C && (C.sourceUrl || (C.scholarId ? 'https://scholar.google.com/citations?user=' + encodeURIComponent(C.scholarId) : null));
    ['scholar-link', 'mini-src'].forEach(function (id) {
      var a = document.getElementById(id);
      if (a && scholarUrl) { a.href = scholarUrl; a.hidden = false; }
    });

    if (!box) return;
    var years = C && C.perYear ? Object.keys(C.perYear).map(Number).sort() : [];
    if (!years.length) { box.hidden = true; return; }

    var still = (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) || /still/.test(location.hash);
    var rows = [], run = 0;
    years.forEach(function (y) { var n = +C.perYear[y] || 0; run += n; rows.push({ year: y, add: n, total: run }); });
    var values = { total: C.total != null ? C.total : run, h: C.hIndex, i10: C.i10Index };

    box.querySelectorAll('[data-count]').forEach(function (el) {
      var v = values[el.getAttribute('data-count')];
      if (v == null) { el.parentNode.hidden = true; return; }
      el._to = v; el.textContent = still ? v : 0;
    });
    if (C.sample) {
      var flag = document.createElement('p');
      flag.className = 'sample'; flag.textContent = 'Sample numbers';
      box.appendChild(flag);
    }

    /* ── the line ─────────────────────────────────────────────────── */
    var host = document.getElementById('growth-chart');
    var W = 340, H = 150, L = 30, R = 22, T = 30, B = 24;
    var max = rows[rows.length - 1].total || 1;
    var step = Math.pow(10, Math.floor(Math.log10(max)));
    step = Math.max(1, max / step >= 5 ? step * 2 : max / step >= 2 ? step : step / 2);
    var top = Math.ceil(max / step) * step;
    function X(i) { return rows.length === 1 ? (L + W - R) / 2 : L + (W - L - R) * i / (rows.length - 1); }
    function Y(v) { return T + (H - T - B) * (1 - v / top); }

    var pts = rows.map(function (r, i) { return X(i).toFixed(1) + ' ' + Y(r.total).toFixed(1); });
    var svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Citations accumulated by year. ' +
      rows.map(function (r) { return r.year + ': ' + r.total + ' in total, ' + r.add + ' new'; }).join('; ') + '.">';
    for (var v = 0; v <= top + 0.001; v += step) {
      svg += '<line class="' + (v === 0 ? 'g-base' : 'g-grid') + '" x1="' + L + '" x2="' + (W - R + 12) + '" y1="' + Y(v) + '" y2="' + Y(v) + '"/>' +
        '<text class="g-tick" x="' + (L - 7) + '" y="' + (Y(v) + 4) + '" text-anchor="end">' + v + '</text>';
    }
    svg += '<path class="g-area" d="M' + X(0).toFixed(1) + ' ' + Y(0) + ' L' + pts.join(' L') + ' L' + X(rows.length - 1).toFixed(1) + ' ' + Y(0) + ' Z"/>' +
      '<path class="g-line" pathLength="1" d="M' + pts.join(' L') + '"/>';
    var half = rows.length === 1 ? 40 : (W - L - R) / (rows.length - 1) / 2;
    rows.forEach(function (r, i) {
      var x = X(i), y = Y(r.total), lastOne = i === rows.length - 1;
      svg += '<g class="g-pt" tabindex="0" data-i="' + i + '">' +
        '<rect class="g-hit" x="' + (x - half) + '" y="' + (T - 22) + '" width="' + (half * 2) + '" height="' + (H - T - B + 22) + '"/>' +
        '<circle class="g-dot" cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="5"/>' +
        '<text class="g-total" x="' + (lastOne ? x - 9 : i === 0 ? x + 8 : x).toFixed(1) + '" y="' + (y - 10).toFixed(1) + '" text-anchor="' + (lastOne ? 'end' : i === 0 ? 'start' : 'middle') + '">' + r.total + '</text>' +
        '<text class="g-year" x="' + x.toFixed(1) + '" y="' + (H - B + 17) + '" text-anchor="middle">' + r.year + '</text></g>';
    });
    host.innerHTML = svg + '</svg><div class="tip" hidden></div>';

    /* ── the h-index picture: papers ranked by citations against the h square ── */
    (function () {
      var hHost = document.getElementById('h-chart'), hNote = document.getElementById('h-note');
      var counts = C.perPaper ? Object.keys(C.perPaper).map(function (k) { return +C.perPaper[k]; }).sort(function (a, b) { return b - a; }) : [];
      if (!hHost || !counts.length) { if (hHost) hHost.parentNode.hidden = true; return; }
      var h = 0; while (h < counts.length && counts[h] >= h + 1) h++;
      var next = h + 1, show = Math.max(next + 2, 6), cap = next + 2;       /* ranks drawn, tallest value drawn */
      var s = 24, L0 = 6, T0 = 18, base = T0 + cap * s, Wd = L0 + show * s + 6, Hd = base + 16;
      var g = '<svg viewBox="0 0 ' + Wd + ' ' + Hd + '" role="img" aria-label="Papers ranked by citations. h-index ' + h + '.">' +
        '<rect class="h-square" x="' + L0 + '" y="' + (base - h * s) + '" width="' + (h * s) + '" height="' + (h * s) + '"/>' +
        '<path class="h-diag" d="M' + L0 + ' ' + base + ' L' + (L0 + cap * s) + ' ' + (base - cap * s) + '"/>' +
        '<path class="g-base" d="M' + L0 + ' ' + base + ' H' + (Wd - 4) + '"/>';
      var needs = [];
      for (var i = 0; i < show; i++) {
        var v = counts[i] || 0, x = L0 + i * s + 3, w = s - 6, drawn = Math.min(v, cap), clipped = v > cap;
        if (i < next && v < next) {                                          /* what is still missing for the next h */
          needs.push((next - v) + ' on paper #' + (i + 1));
          g += '<rect class="h-need" x="' + x + '" y="' + (base - next * s) + '" width="' + w + '" height="' + ((next - v) * s) + '"/>';
        }
        if (v) g += '<rect class="' + (i < h ? 'h-in' : 'h-out') + '" x="' + x + '" y="' + (base - drawn * s) + '" width="' + w + '" height="' + (drawn * s) + '" rx="2"/>';
        if (v) g += '<text class="h-val" x="' + (x + w / 2) + '" y="' + (base - drawn * s - 4) + '" text-anchor="middle">' + v + (clipped ? '↑' : '') + '</text>';
        g += '<text class="h-rank" x="' + (x + w / 2) + '" y="' + (base + 12) + '" text-anchor="middle">' + (i + 1) + '</text>';
      }
      hHost.innerHTML = g + '</svg>';
      var missing = needs.reduce(function (sum, t) { return sum + parseInt(t, 10); }, 0);
      if (hNote) hNote.innerHTML = '<b>h-index ' + h + '</b>: ' + h + ' papers with ' + h + '+ citations each (the shaded square).<br>' +
        '<b>h-index ' + next + '</b> needs ' + missing + ' more citation' + (missing === 1 ? '' : 's') + ': ' + needs.join(', ') + '.';
    })();

    /* hover / focus tooltip */
    var tip = host.querySelector('.tip');
    function show(g) {
      var r = rows[+g.getAttribute('data-i')], dot = g.querySelector('.g-dot').getBoundingClientRect(), f = box.getBoundingClientRect();
      tip.innerHTML = '<b>' + r.year + '</b> · ' + r.total + ' citations so far<br>+' + r.add + ' that year';
      tip.style.left = Math.max(84, Math.min(f.width - 84, dot.left + dot.width / 2 - f.left)) + 'px';
      tip.style.top = (dot.top - f.top - 8) + 'px';
      tip.hidden = false;
    }
    host.addEventListener('pointerover', function (e) { var g = e.target.closest('.g-pt'); if (g) show(g); });
    host.addEventListener('pointerleave', function () { tip.hidden = true; });
    host.addEventListener('focusin', function (e) { var g = e.target.closest('.g-pt'); if (g) show(g); });
    host.addEventListener('focusout', function () { tip.hidden = true; });

    /* draw the line and count up once it is on screen */
    function play() {
      box.classList.add('is-in');
      if (still) return;
      var t0 = performance.now();
      (function tick(t) {
        var k = Math.min(1, (t - t0) / 1100), e = 1 - Math.pow(1 - k, 3);
        box.querySelectorAll('[data-count]').forEach(function (el) { if (el._to != null) el.textContent = Math.round(el._to * e); });
        if (k < 1) requestAnimationFrame(tick);
      })(t0);
    }
    if (still || !('IntersectionObserver' in window)) play();
    else {
      var io = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { io.disconnect(); play(); } }, { threshold: 0.4 });
      io.observe(box);
    }
  });
})();
