/* rmap.js — research map. Columns are topics, bands are years (newest on top).
   Each paper is a dot with its name beside it. Papers that continue the same work share a
   vertical "line of work"; a line that grew out of an earlier paper forks off that paper.
   Pointing at a paper fades the rest, links related work in other topics with dotted lines
   and shows a card in the empty corner of the map (or under the dot when there is none). */
(function () {
  'use strict';
  var host = document.getElementById('rmap'); if (!host) return;
  var esc = U.esc;

  /* ── the map's own data: topics, lines of work, ring marks ─────────── */
  var TOPICS = [
    { id: 'clin', label: 'Clinical AI', gloss: 'Segmentation, diagnosis and multimodal classification for medicine.',
      lines: [
        { id: 'seg',  name: 'Label-efficient segmentation', papers: ['miua2025-drasu', 'sipaim2025-fsts'] },
        { id: 'ssl',  name: 'Semi-supervised classification', from: 'sipaim2025-fsts', papers: ['cvprw2026-fammatch'] },
        { id: 'fs',   name: 'Feature-selection diagnosis', papers: ['sncs2024-braintumor', 'scirep2025-eeg'] },
        { id: 'fuse', name: 'Fusion for imperfect data', papers: ['cbms2026-hcafnet', 'iconip2026-ciml'] }
      ] },
    { id: 'mm', label: 'Multimodal & language', gloss: 'Audio-language models, memes and how LLMs carry information.',
      lines: [
        { id: 'llm', name: 'Reliability of language models', papers: ['arxiv2025-dlmul', 'aacl2025-whr'] },
        { id: 'alm', name: 'Grounded audio-language models', from: 'aacl2025-whr', papers: ['emnlp2026-tempo'] },
        { id: 'mem', name: 'Multimodal fusion', papers: ['kbs2026-damm'] }
      ] },
    { id: 'doc', label: 'Documents & benchmarks', gloss: 'Document layout and the shared tasks I co-organise.',
      lines: [
        { id: 'lay', name: 'Document layout', papers: ['ceur2024-mads', 'icdar2025-hilex'] },
        { id: 'chal', name: 'Shared tasks', papers: ['icdec2025-comsys6', 'icpr2026-vistac2', 'icmew2026-echo'] }
      ] },
    { id: 'less', label: 'Learning with less', gloss: 'Lightweight and federated networks, forecasting and optimisation.',
      lines: [
        { id: 'eff', name: 'Efficient networks', papers: ['2025-vehicle-pruning', 'icpr2026-lifganet'] },
        { id: 'fed', name: 'Federated learning', from: '2025-vehicle-pruning', papers: ['icpr2026-qsfl'] },
        { id: 'fc',  name: 'Forecasting & optimisation', papers: ['2023-imbalanced', '2024-asbo', '2025-stocktrendnet', '2025-finstocknet'] }
      ] }
  ];
  var byId = {}; publications.forEach(function (p) { byId[p.id] = p; });
  var THEME = {}; (typeof researchThemes !== 'undefined' ? researchThemes : []).forEach(function (t) { THEME[t.id] = t.short || t.label; });

  /* every paper must sit somewhere: papers not named above join their topic's catch-all line */
  var placed = {};
  TOPICS.forEach(function (t) { t.lines.forEach(function (l) { l.papers = l.papers.filter(function (id) { return byId[id]; }); l.papers.forEach(function (id) { placed[id] = { t: t, l: l }; }); }); });
  publications.forEach(function (p) {
    if (placed[p.id]) return;
    var t = TOPICS[U.LINES.indexOf(U.lineOf(p))] || TOPICS[3], l = t.lines.filter(function (x) { return x.id === 'other'; })[0];
    if (!l) { l = { id: 'other', name: 'Other work', papers: [] }; t.lines.push(l); }
    l.papers.push(p.id); placed[p.id] = { t: t, l: l };
  });
  function ringed(p) { return /oral/i.test(p.venue + ' ' + (p.note || '')) || p.selected; }
  function ringWhy(p) { return /oral/i.test(p.venue + ' ' + (p.note || '')) ? 'Oral' : p.selected ? 'Selected work' : ''; }
  function label(p) { return p.short || String(p.title).split(':')[0]; }
  function note(p) { return U.venueShort(p.venue) + " '" + String(p.year).slice(2); }

  /* related work in other topics: papers that share a research theme */
  function related(id) {
    var p = byId[id], me = placed[id].t, out = [];
    publications.forEach(function (q) {
      if (q.id === id || placed[q.id].t === me) return;
      var shared = (p.topics || []).filter(function (t) { return (q.topics || []).indexOf(t) >= 0; });
      if (shared.length) out.push({ id: q.id, why: 'Both on ' + (THEME[shared[0]] || shared[0]).toLowerCase() + '.' });
    });
    return out.sort(function (a, b) { return Math.abs(byId[a.id].year - p.year) - Math.abs(byId[b.id].year - p.year); }).slice(0, 3);
  }

  var years = publications.map(function (p) { return p.year; }).filter(function (y, i, a) { return a.indexOf(y) === i; }).sort(function (a, b) { return b - a; });
  var sum = document.getElementById('map-sum');
  if (sum) sum.textContent = publications.length + ' papers in ' + TOPICS.length + ' topics, ' + years[years.length - 1] + ' to ' + years[0];

  var canHover = matchMedia('(hover: hover)').matches, sel = null, timer = null, L = null;

  function layout() {
    var W = host.clientWidth, wide = W >= 760, cols = wide ? 4 : W >= 500 ? 2 : 1;
    var GUT = 40, ROW = wide ? 19 : 26, BAND = wide ? 10 : 8, GAP = wide ? 16 : 20, PAD = 5, PITCH = 10;
    var laneW = (W - GUT - GAP * (cols - 1)) / cols;
    var dots = {}, rails = [], heads = [], yearRows = [], rules = [], y = 0;
    for (var g = 0; g < TOPICS.length; g += cols) {
      var group = TOPICS.slice(g, g + cols);
      /* header row: measure gloss height roughly from characters per line */
      var headH = 0;
      group.forEach(function (t, i) {
        var x = GUT + i * (laneW + GAP), cpl = Math.max(18, Math.floor(laneW / (wide ? 6.1 : 6.6)));
        var h = (wide ? 22 : 24) + Math.ceil(t.gloss.length / cpl) * (wide ? 16.5 : 18);
        headH = Math.max(headH, h);
        var n = t.lines.reduce(function (s, l) { return s + l.papers.length; }, 0);
        heads.push({ t: t, x: x, y: y, w: laneW, n: n });
      });
      y += headH + 8;
      rules.push({ y: y, cls: 'head' });
      y += BAND;
      var gYears = years.filter(function (yr) { return group.some(function (t) { return t.lines.some(function (l) { return l.papers.some(function (id) { return byId[id].year === yr; }); }); }); });
      gYears.forEach(function (yr, yi) {
        var rowsNeeded = 1;
        group.forEach(function (t) { var c = 0; t.lines.forEach(function (l) { l.papers.forEach(function (id) { if (byId[id].year === yr) c++; }); }); rowsNeeded = Math.max(rowsNeeded, c); });
        if (yi) rules.push({ y: y - BAND / 2, cls: 'yr' });
        yearRows.push({ yr: yr, y: y, h: ROW });
        group.forEach(function (t, i) {
          var x0 = GUT + i * (laneW + GAP), k = 0, used = t.lines.filter(function (l) { return l.papers.length; });
          used.forEach(function (l, li) {
            l.papers.forEach(function (id) {
              if (byId[id].year !== yr) return;
              dots[id] = { id: id, x: x0 + PAD + li * PITCH, y: y + k * ROW + ROW / 2, lane: x0, laneW: laneW, textX: x0 + PAD + (used.length - 1) * PITCH + 12, line: l, topic: t };
              k++;
            });
          });
        });
        y += rowsNeeded * ROW + BAND;
      });
      y += wide ? 6 : 26;
    }
    /* rails and forks */
    TOPICS.forEach(function (t) {
      t.lines.forEach(function (l) {
        var ds = l.papers.map(function (id) { return dots[id]; }).filter(Boolean);
        if (!ds.length) return;
        var top = Math.min.apply(null, ds.map(function (d) { return d.y; })), bot = Math.max.apply(null, ds.map(function (d) { return d.y; })), x = ds[0].x;
        var parent = l.from && dots[l.from];
        if (parent) rails.push({ line: l, d: 'M' + parent.x + ' ' + parent.y + ' C' + parent.x + ' ' + (parent.y - 9) + ' ' + x + ' ' + (parent.y - 6) + ' ' + x + ' ' + (parent.y - 15) + ' V' + top });
        else if (ds.length > 1) rails.push({ line: l, d: 'M' + x + ' ' + bot + ' V' + top });
      });
    });
    var H = y;
    /* legend / card corner: the widest bottom-right run of columns with nothing under some height */
    var corner = null;
    if (wide) {
      for (var k = 2; k >= 1; k--) {
        var x0 = GUT + (4 - k) * (laneW + GAP), lowest = 0;
        Object.keys(dots).forEach(function (id) { var d = dots[id]; if (d.lane >= x0 - 1) lowest = Math.max(lowest, d.y); });
        var w = W - x0, h = H - lowest - 18;
        if (w >= 290 && h >= 128) { corner = { x: x0, y: lowest + 18, w: w, h: h }; break; }
      }
    }
    if (!corner) H += 150;
    return { W: W, H: H, wide: wide, ROW: ROW, GUT: GUT, dots: dots, rails: rails, heads: heads, yearRows: yearRows, rules: rules, corner: corner, legendY: y + 18, laneW: laneW };
  }

  var KEY = '<div class="rm-key">' +
    '<div><svg viewBox="0 0 30 12"><circle cx="15" cy="6" r="3.2" class="k-dot"/></svg>One paper, in its topic and year</div>' +
    '<div><svg viewBox="0 0 30 12"><path d="M15 1 V11" class="k-rail"/><circle cx="15" cy="2.5" r="2.4" class="k-dot"/><circle cx="15" cy="9.5" r="2.4" class="k-dot"/></svg>Papers in one line of work</div>' +
    '<div><svg viewBox="0 0 30 12"><circle cx="15" cy="6" r="5" class="k-ring"/><circle cx="15" cy="6" r="2.5" class="k-core"/></svg>Selected paper</div>' +
    '<div><svg viewBox="0 0 30 12"><path d="M2 6 H28" class="k-rel"/></svg>Related work elsewhere, shown when you ' + (canHover ? 'point at' : 'tap') + ' a paper</div></div>';

  function render() {
    L = layout();
    var s = '<svg class="rm-svg" width="' + L.W + '" height="' + L.H + '" aria-hidden="true">';
    L.rules.forEach(function (r) {
      var x2 = L.W; if (L.corner && r.y > L.corner.y) x2 = L.corner.x - 12;
      s += '<line class="rm-rule ' + r.cls + '" x1="' + (r.cls === 'head' ? L.GUT : 0) + '" x2="' + x2 + '" y1="' + r.y + '" y2="' + r.y + '"/>';
    });
    L.rails.forEach(function (r) { s += '<path class="rm-rail" data-line="' + r.line.id + '" d="' + r.d + '"/>'; });
    s += '<g class="rm-rels"></g>';
    Object.keys(L.dots).forEach(function (id) {
      var d = L.dots[id], p = byId[id];
      s += ringed(p)
        ? '<g class="rm-dot ring" data-id="' + id + '"><circle cx="' + d.x + '" cy="' + d.y + '" r="5" class="r"/><circle cx="' + d.x + '" cy="' + d.y + '" r="2.5" class="c"/></g>'
        : '<g class="rm-dot" data-id="' + id + '"><circle cx="' + d.x + '" cy="' + d.y + '" r="3.2" class="c"/></g>';
    });
    s += '</svg>';
    var html = '';
    L.heads.forEach(function (h) {
      html += '<div class="rm-topic" style="left:' + h.x + 'px;top:' + h.y + 'px;width:' + h.w + 'px"><h3>' + esc(h.t.label) + '<span>' + h.n + '</span></h3><p>' + esc(h.t.gloss) + '</p></div>';
    });
    L.yearRows.forEach(function (r) { html += '<div class="rm-year" style="top:' + r.y + 'px;height:' + r.h + 'px;line-height:' + r.h + 'px">' + r.yr + '</div>'; });
    Object.keys(L.dots).forEach(function (id) {
      var d = L.dots[id], p = byId[id];
      html += '<a class="rm-paper" data-id="' + id + '" href="publications.html#' + id + '" style="left:' + d.textX + 'px;top:' + (d.y - L.ROW / 2) + 'px;height:' + L.ROW + 'px;line-height:' + L.ROW + 'px;width:' + (d.lane + d.laneW - d.textX) + 'px">' +
        '<b>' + esc(label(p)) + '</b><i>' + esc(note(p)) + '</i></a>';
    });
    var cs = L.corner ? 'left:' + L.corner.x + 'px;top:' + L.corner.y + 'px;width:' + L.corner.w + 'px' : 'left:0;top:' + L.legendY + 'px;width:100%';
    html += '<div class="rm-corner' + (L.corner ? '' : ' below') + '" style="' + cs + '">' + KEY + '</div><div class="rm-card" hidden></div>';
    host.style.height = L.H + 'px';
    host.innerHTML = s + html;
    if (sel) select(sel, true);
  }

  function select(id, keep) {
    sel = id;
    var d = L.dots[id], p = byId[id], rel = related(id), on = {};
    d.line.papers.forEach(function (x) { on[x] = 1; });
    if (d.line.from) on[d.line.from] = 1;
    var kids = []; /* lines that grew out of this paper's line */
    d.topic.lines.forEach(function (l) { if (l.from && d.line.papers.indexOf(l.from) >= 0) { kids.push(l.id); l.papers.forEach(function (x) { on[x] = 1; }); } });
    rel.forEach(function (r) { on[r.id] = 1; });
    host.classList.add('is-active');
    host.querySelectorAll('[data-id]').forEach(function (el) { var i = el.getAttribute('data-id'); el.classList.toggle('is-on', !!on[i]); el.classList.toggle('is-hot', i === id); });
    host.querySelectorAll('.rm-rail').forEach(function (el) { var li = el.getAttribute('data-line'); el.classList.toggle('is-on', li === d.line.id || kids.indexOf(li) >= 0); });
    host.querySelector('.rm-rels').innerHTML = rel.map(function (r) { var q = L.dots[r.id]; return q ? '<path class="rm-rel" d="M' + d.x + ' ' + d.y + ' L' + q.x + ' ' + q.y + '"/>' : ''; }).join('');
    var parent = d.line.from && byId[d.line.from];
    var why = ringWhy(p);
    var card = host.querySelector('.rm-card');
    card.innerHTML = '<b class="t">' + esc(p.title) + '</b>' +
      '<p class="v">' + esc(p.venue) + (/\d{4}/.test(p.venue) ? '' : ', ' + p.year) + (why ? ' · <em>' + why + '</em>' : '') + '</p>' +
      '<p>Line of work: <b>' + esc(d.line.name) + '</b>' + (parent ? ', which follows from ' + esc(label(parent)) : '') + '.</p>' +
      rel.map(function (r) { return '<p>Related: <b>' + esc(label(byId[r.id])) + '</b> in ' + esc(placed[r.id].t.label) + '. ' + esc(r.why) + '</p>'; }).join('') +
      (canHover ? '' : '<p><a href="publications.html#' + id + '"><b>Read the paper →</b></a></p>');
    if (L.corner) {
      card.style.cssText = 'left:' + L.corner.x + 'px;top:' + L.corner.y + 'px;width:' + L.corner.w + 'px';
      host.querySelector('.rm-corner').style.visibility = 'hidden';
    } else {
      var w = Math.min(L.W, 340), left = Math.max(0, Math.min(L.W - w, d.lane));
      card.style.cssText = 'left:' + left + 'px;top:' + (d.y + L.ROW / 2 + 4) + 'px;width:' + w + 'px';
    }
    card.hidden = false;
  }
  function clear() {
    sel = null; host.classList.remove('is-active');
    host.querySelectorAll('.is-on, .is-hot').forEach(function (el) { el.classList.remove('is-on', 'is-hot'); });
    var rels = host.querySelector('.rm-rels'); if (rels) rels.innerHTML = '';
    var card = host.querySelector('.rm-card'); if (card) card.hidden = true;
    var c = host.querySelector('.rm-corner'); if (c) c.style.visibility = '';
  }
  function idOf(e) { var el = e.target.closest && e.target.closest('[data-id]'); return el && host.contains(el) ? el.getAttribute('data-id') : null; }

  if (canHover) {
    host.addEventListener('mouseover', function (e) { var id = idOf(e); if (id) { clearTimeout(timer); if (id !== sel) select(id); } });
    host.addEventListener('mouseout', function (e) { if (idOf(e)) { clearTimeout(timer); timer = setTimeout(clear, 140); } });
    host.addEventListener('click', function (e) { var g = e.target.closest('.rm-dot'); if (g) location.href = 'publications.html#' + g.getAttribute('data-id'); });
  } else {
    host.addEventListener('click', function (e) {
      if (e.target.closest('.rm-card a')) return;
      var id = idOf(e);
      if (id) { e.preventDefault(); if (id === sel) clear(); else select(id); }
      else if (!e.target.closest('.rm-card')) clear();
    });
    document.addEventListener('click', function (e) { if (sel && !host.contains(e.target)) clear(); });
  }
  host.addEventListener('focusin', function (e) { var id = idOf(e); if (id) select(id); });
  host.addEventListener('focusout', function () { clear(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && sel) clear(); });

  render();
  var lastW = host.clientWidth;
  if ('ResizeObserver' in window) new ResizeObserver(function () { if (host.clientWidth !== lastW) { lastW = host.clientWidth; render(); } }).observe(host);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(render);
})();
