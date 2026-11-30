/* board.js — Fig. 1: one sketch of the whole body of work that can be
   rearranged by theme, by year or by people. Everything is drawn from
   data/publications.js (through window.UA, set up in site.js).
   Nodes ease toward a target position; dragging one lets it spring back. */
(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', function () {
    var UA = window.UA, host = document.getElementById('board'), card = document.getElementById('board-card');
    if (!UA || !host || !UA.pubs.length) return;

    var NS = 'http://www.w3.org/2000/svg';
    var reduced = (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) || /still/.test(location.hash);
    var THEME_RING = ['clinical', 'multimodal', 'bench', 'language', 'document', 'forecast', 'efficient', 'lowsup'];
    var CAPTIONS = {
      theme: 'Each dot is a paper, pulled toward the themes it belongs to. Drag things around; they find their way back.',
      year: 'The same papers, stacked by the year they came out.',
      people: 'The same papers in the middle, and around them everyone I wrote them with.'
    };

    var svg, W, H, narrow, drag = null, moved = false, visible = true, running = false;
    var m = /view=(theme|year)/.exec(location.hash);
    var view = m ? m[1] : 'theme', started = false;
    var nodes = [], edges = [], byKey = {};

    function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
    function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

    /* ── Graph ────────────────────────────────────────────────────── */
    function add(kind, id, data, label) {
      var n = { kind: kind, id: id, data: data, label: label, x: 0, y: 0, tx: 0, ty: 0, links: [], ph: nodes.length * 2.399 };
      nodes.push(n); byKey[kind + ':' + id] = n; return n;
    }
    function link(a, b, type) { if (!a || !b) return; edges.push({ a: a, b: b, type: type }); a.links.push(b); b.links.push(a); }

    var me = add('me', 'me', null, 'me');
    UA.themes.forEach(function (t) { add('theme', t.id, t, t.label); });
    UA.pubs.forEach(function (p) { add('paper', p.id, p, UA.shortTitle(p)); });
    UA.collabList.forEach(function (c) { add('person', c.name, c, c.name); });
    UA.pubs.forEach(function (p) {
      (p.topics || []).forEach(function (t) { link(byKey['paper:' + p.id], byKey['theme:' + t], 'pt'); });
    });
    UA.collabList.forEach(function (c) {
      c.pubs.forEach(function (p) { link(byKey['paper:' + p.id], byKey['person:' + c.name], 'pp'); });
    });
    var themes = nodes.filter(function (n) { return n.kind === 'theme'; });
    var papers = nodes.filter(function (n) { return n.kind === 'paper'; });
    var people = nodes.filter(function (n) { return n.kind === 'person'; });

    /* ── Drawing ──────────────────────────────────────────────────── */
    function el(name, attrs, parent) {
      var e = document.createElementNS(NS, name);
      for (var k in attrs) e.setAttribute(k, attrs[k]);
      if (parent) parent.appendChild(e);
      return e;
    }

    function build() {
      narrow = host.clientWidth < 640;
      if (narrow && !started && !m) view = 'year';      /* on a phone the by-year list reads better than the map */
      started = true;
      W = narrow ? 600 : 1040; H = narrow ? 1040 : 640;
      host.innerHTML = '';
      svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, 'class': 'board-svg', role: 'group', 'aria-label': 'Map of papers, themes and co-authors' }, host);
      svg.innerHTML =
        '<defs><filter id="rough" x="-4%" y="-4%" width="108%" height="108%">' +
        '<feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="2" seed="7" result="n"/>' +
        '<feDisplacementMap in="SourceGraphic" in2="n" scale="4"/></filter></defs>';
      var gAxis = el('g', { 'class': 'axis', filter: 'url(#rough)' }, svg);
      var gEdges = el('g', { 'class': 'edges', filter: 'url(#rough)' }, svg);
      var gNodes = el('g', { 'class': 'nodes' }, svg);
      svg._axis = gAxis;

      edges.forEach(function (e) { e.el = el('path', { 'class': 'e e-' + e.type }, gEdges); });

      nodes.forEach(function (n) {
        var cls = 'n n-' + n.kind;
        if (n.kind === 'paper') cls += ' t-' + n.data.type;
        if (n.kind === 'person' && n.data.pubs.length < 2) cls += ' minor';
        var g = el('g', { 'class': cls, tabindex: n.kind === 'me' ? -1 : 0, role: 'button' }, gNodes);
        var r = n.kind === 'me' ? 24 : n.kind === 'paper' ? 9 : n.kind === 'person' ? 3.5 + n.data.pubs.length * 1.3 : 0;
        el('circle', { 'class': 'hit', r: n.kind === 'theme' ? 46 : 20 }, g);
        if (r) el('circle', { 'class': 'dot', r: r }, g);
        n.text = el('text', { 'class': 'lab' }, g);
        n.text.textContent = n.label;
        g.setAttribute('aria-label', aria(n));
        n.el = g; g._n = n;
        n.x = n.tx = W / 2; n.y = n.ty = H / 2;
      });

      svg.addEventListener('pointerdown', onDown);
      svg.addEventListener('pointermove', onMove);
      svg.addEventListener('pointerup', onUp);
      svg.addEventListener('pointercancel', function () { drag = null; });
      svg.addEventListener('pointerover', function (e) { var n = nodeOf(e.target); if (n && !drag) setActive(n); });
      svg.addEventListener('pointerleave', function () { if (!drag) setActive(null); });
      svg.addEventListener('focusin', function (e) { var n = nodeOf(e.target); if (n) setActive(n); });
      svg.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        var n = nodeOf(e.target); if (!n) return;
        e.preventDefault(); act(n);
      });

      setView(view, true);
    }

    function aria(n) {
      if (n.kind === 'paper') return n.data.title + ', ' + n.data.venue + ' ' + n.data.year;
      if (n.kind === 'person') return n.label + ', ' + n.data.pubs.length + ' shared paper' + (n.data.pubs.length === 1 ? '' : 's');
      if (n.kind === 'theme') return 'Theme: ' + n.label;
      return 'Utathya';
    }
    function nodeOf(t) { var g = t && t.closest ? t.closest('.n') : null; return g ? g._n : null; }

    /* ── Layouts ──────────────────────────────────────────────────── */
    function lab(n, dx, dy, anchor) {
      n.text.setAttribute('x', dx); n.text.setAttribute('y', dy); n.text.setAttribute('text-anchor', anchor);
    }

    /* push overlapping targets apart; (sx, sy) is the personal space of a label */
    function relax(list, fixed, sx, sy) {
      var home = list.map(function (n) { return { x: n.tx, y: n.ty }; });
      list.forEach(function (n, i) { n.tx += Math.cos(i * 2.4) * 6; n.ty += Math.sin(i * 2.4) * 6; });
      for (var it = 0; it < 260; it++) {
        for (var i = 0; i < list.length; i++) {
          var a = list[i];
          for (var j = 0; j < list.length + fixed.length; j++) {
            if (j === i) continue;
            var b = j < list.length ? list[j] : fixed[j - list.length];
            var isFixed = j >= list.length;
            var kx = isFixed ? b.sx : sx, ky = isFixed ? b.sy : sy;
            var dx = (a.tx - b.tx) / kx, dy = (a.ty - b.ty) / ky;
            var d = Math.sqrt(dx * dx + dy * dy) || 0.01;
            if (d < 1) {
              var push = (1 - d) * (isFixed ? 0.5 : 0.25);
              a.tx += dx / d * push * kx; a.ty += dy / d * push * ky;
            }
          }
          a.tx += (home[i].x - a.tx) * 0.02; a.ty += (home[i].y - a.ty) * 0.02;
          a.tx = clamp(a.tx, 50, W - 50); a.ty = clamp(a.ty, 40, H - 30);
        }
      }
    }

    function layoutTheme() {
      var cx = W / 2, cy = H / 2, rx = W * (narrow ? 0.3 : 0.36), ry = H * (narrow ? 0.4 : 0.37);
      var ring = THEME_RING.map(function (id) { return byKey['theme:' + id]; }).filter(Boolean);
      themes.forEach(function (t) { if (ring.indexOf(t) === -1) ring.push(t); });
      ring.forEach(function (t, i) {
        var a = (-90 + 360 / ring.length * i) * Math.PI / 180;
        t.text.textContent = narrow && t.data.short ? t.data.short : t.label;
        var half = t.text.textContent.length * (narrow ? 6.2 : 5.2) + 8;
        t.tx = clamp(cx + rx * Math.cos(a), half, W - half);
        t.ty = cy + ry * Math.sin(a);
        t.sx = half + 58; t.sy = 44;
        lab(t, 0, 8, 'middle');
      });
      me.tx = cx; me.ty = cy; me.sx = 70; me.sy = 46; lab(me, 0, 8, 'middle');
      papers.forEach(function (p) {
        var ts = p.links.filter(function (l) { return l.kind === 'theme'; });
        var x = cx, y = cy;
        if (ts.length) {
          x = ts.reduce(function (s, t) { return s + t.tx; }, 0) / ts.length;
          y = ts.reduce(function (s, t) { return s + t.ty; }, 0) / ts.length;
        }
        p.tx = x * 0.6 + cx * 0.4; p.ty = y * 0.6 + cy * 0.4;
        lab(p, 0, -16, 'middle');
      });
      relax(papers, ring.concat([me]), narrow ? 120 : 104, narrow ? 58 : 40);
      svg._axis.innerHTML = '';
    }

    function layoutYear() {
      var years = [];
      papers.forEach(function (p) { if (years.indexOf(p.data.year) === -1) years.push(p.data.year); });
      years.sort();
      if (narrow) {                             /* phones: one column, newest year on top */
        var yy = 60, ax = '<path d="M150 30 L150 ' + (H - 30) + '"/>';
        var step = Math.min(46, (H - 90 - years.length * 26) / papers.length);
        years.slice().reverse().forEach(function (y) {
          ax += '<text class="axis-year" x="128" y="' + (yy + 11) + '" text-anchor="end">' + y + '</text>';
          papers.filter(function (p) { return p.data.year === y; }).forEach(function (p) {
            p.tx = 150; p.ty = yy; lab(p, 20, 6, 'start'); yy += step;
          });
          yy += 26;
        });
        svg._axis.innerHTML = ax;
        return;
      }
      var x0 = W * (narrow ? 0.07 : 0.16), x1 = W * (narrow ? 0.7 : 0.76), base = H - 96;
      var most = Math.max.apply(null, years.map(function (y) { return papers.filter(function (p) { return p.data.year === y; }).length; }));
      var gap = Math.min(52, (base - 70) / Math.max(1, most - 1));
      var axis = '<path d="M' + (x0 - 30) + ' ' + (base + 30) + ' L' + (W - 30) + ' ' + (base + 30) + '"/>';
      years.forEach(function (y, i) {
        var x = years.length === 1 ? W / 2 : x0 + (x1 - x0) * i / (years.length - 1);
        var col = papers.filter(function (p) { return p.data.year === y; }).reverse();   /* oldest listed at the bottom */
        col.forEach(function (p, j) { p.tx = x; p.ty = base - j * gap; lab(p, 17, 5, 'start'); });
        axis += '<path d="M' + x + ' ' + (base + 22) + ' L' + x + ' ' + (base + 38) + '"/>' +
          '<text class="axis-year" x="' + x + '" y="' + (base + 68) + '" text-anchor="middle">' + y + '</text>';
      });
      svg._axis.innerHTML = axis;
    }

    function layoutPeople() {
      var cx = W / 2, cy = H / 2;
      var prx = W * (narrow ? 0.2 : 0.17), pry = H * (narrow ? 0.17 : 0.21);
      var orx = W * (narrow ? 0.42 : 0.4), ory = H * (narrow ? 0.43 : 0.41);
      me.tx = cx; me.ty = cy; lab(me, 0, 8, 'middle');
      papers.forEach(function (p, i) {
        var a = (-90 + 360 / papers.length * i) * Math.PI / 180;
        p.ang = a; p.tx = cx + prx * Math.cos(a); p.ty = cy + pry * Math.sin(a);
        if (Math.sin(a) > 0.3) lab(p, Math.cos(a) < 0 ? -15 : 15, 6, Math.cos(a) < 0 ? 'end' : 'start');
        else lab(p, 0, Math.sin(a) < -0.2 ? 24 : -15, 'middle');
      });
      /* each person wants to sit at the average direction of their papers */
      people.forEach(function (q) {
        var sx = 0, sy = 0;
        q.links.forEach(function (p) { sx += Math.cos(p.ang); sy += Math.sin(p.ang); });
        q.want = Math.atan2(sy, sx);
      });
      var order = people.slice().sort(function (a, b) { return a.want - b.want; });
      var step = 2 * Math.PI / order.length, best = 0, bestCost = Infinity;
      for (var k = 0; k < order.length; k++) {
        var off = -Math.PI + k * step, cost = 0;
        order.forEach(function (q, i) {
          var d = Math.abs(off + i * step - q.want) % (2 * Math.PI);
          cost += Math.min(d, 2 * Math.PI - d);
        });
        if (cost < bestCost) { bestCost = cost; best = off; }
      }
      order.forEach(function (q, i) {
        var a = best + i * step, c = Math.cos(a), s = Math.sin(a);
        q.tx = cx + orx * c; q.ty = cy + ory * s;
        if (narrow) lab(q, 0, s < 0 ? -12 : 22, 'middle');
        else if (c > 0.3) lab(q, 11, 5, 'start');
        else if (c < -0.3) lab(q, -11, 5, 'end');
        else lab(q, 0, s < 0 ? -(11 + (i % 2) * 15) : 21 + (i % 2) * 15, 'middle');
      });
      svg._axis.innerHTML = '';
    }

    function setView(v, first) {
      view = v;
      svg.setAttribute('class', 'board-svg view-' + v + (narrow ? ' is-narrow' : ''));
      (v === 'theme' ? layoutTheme : v === 'year' ? layoutYear : layoutPeople)();
      document.querySelectorAll('[data-view]').forEach(function (b) {
        var on = b.getAttribute('data-view') === v;
        b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on);
      });
      nodes.forEach(function (n) {              /* keep hidden things out of the tab order */
        var hidden = n.kind === 'me' || (n.kind === 'person' && v !== 'people') || (n.kind === 'theme' && v !== 'theme');
        n.el.setAttribute('tabindex', hidden ? -1 : 0);
      });
      setActive(null);
      if (reduced) nodes.forEach(function (n) { n.x = n.tx; n.y = n.ty; });
      start();
    }

    /* ── Motion ───────────────────────────────────────────────────── */
    function start() { if (!running) { running = true; requestAnimationFrame(frame); } }

    function frame(t) {
      if (!visible) { running = false; return; }
      nodes.forEach(function (n) {
        if (n !== drag) { n.x += (n.tx - n.x) * 0.1; n.y += (n.ty - n.y) * 0.1; }
        var ox = reduced || n === drag ? 0 : Math.sin(t / 1500 + n.ph) * 2.4;
        var oy = reduced || n === drag ? 0 : Math.cos(t / 1900 + n.ph * 1.7) * 2.4;
        n.px = n.x + ox; n.py = n.y + oy;
        n.el.setAttribute('transform', 'translate(' + n.px.toFixed(1) + ' ' + n.py.toFixed(1) + ')');
      });
      var want = view === 'theme' ? 'pt' : view === 'people' ? 'pp' : '';
      edges.forEach(function (e) {
        if (e.type !== want) return;
        var ax = e.a.px, ay = e.a.py, bx = e.b.px, by = e.b.py;
        var mx = (ax + bx) / 2 + (by - ay) * 0.06, my = (ay + by) / 2 - (bx - ax) * 0.06;
        e.el.setAttribute('d', 'M' + ax.toFixed(1) + ' ' + ay.toFixed(1) + ' Q' + mx.toFixed(1) + ' ' + my.toFixed(1) + ' ' + bx.toFixed(1) + ' ' + by.toFixed(1));
      });
      requestAnimationFrame(frame);
    }

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) {
        visible = en[0].isIntersecting;
        if (visible) start();
      }).observe(host);
    }

    /* ── Interaction ──────────────────────────────────────────────── */
    function svgPoint(e) {
      var pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
      return pt.matrixTransform(svg.getScreenCTM().inverse());
    }
    function onDown(e) {
      var n = nodeOf(e.target); if (!n) return;
      drag = n; moved = false; drag._sx = e.clientX; drag._sy = e.clientY;
      n.el.setPointerCapture(e.pointerId);
      setActive(n);
    }
    function onMove(e) {
      if (!drag) return;
      if (Math.abs(e.clientX - drag._sx) + Math.abs(e.clientY - drag._sy) > 6) moved = true;
      if (!moved) return;
      var p = svgPoint(e); drag.x = p.x; drag.y = p.y;
    }
    function onUp(e) {
      var n = drag; drag = null;
      if (n && !moved) act(n);
    }

    function act(n) {
      if (n.kind === 'paper') UA.focusPub(n.id);
      else if (n.kind === 'theme') UA.filter('topic', n.id);
      else if (n.kind === 'person') UA.filter('author', n.id);
    }

    function setActive(n) {
      nodes.forEach(function (x) { x.el.classList.remove('is-active', 'is-near'); });
      edges.forEach(function (e) { e.el.classList.toggle('is-active', !!n && (e.a === n || e.b === n)); });
      svg.classList.toggle('has-active', !!n);
      if (!n) { if (card) card.innerHTML = esc(CAPTIONS[view]); return; }
      n.el.classList.add('is-active');
      n.links.forEach(function (l) { l.el.classList.add('is-near'); });
      if (!card) return;
      if (n.kind === 'paper') {
        var p = n.data;
        card.innerHTML = '<b>' + esc(p.title) + '</b> <i>' + esc(UA.shortVenue(p)) + '.</i> ' + esc(p.abstract || '') +
          ' <span class="hand">click to open it below</span>';
      } else if (n.kind === 'theme') {
        var np = n.links.length;
        card.innerHTML = '<b>' + esc(n.label) + '</b> — ' + esc(n.data.blurb) + ' ' + np + (np === 1 ? ' paper' : ' papers') +
          '. <span class="hand">click to list them</span>';
      } else if (n.kind === 'person') {
        card.innerHTML = '<b>' + esc(n.label) + '</b> — ' + n.data.pubs.map(function (p) {
          return esc(UA.shortTitle(p)) + ' (' + esc(UA.shortVenue(p)) + ')';
        }).join(', ') + '. <span class="hand">click to list them</span>';
      } else {
        card.innerHTML = '<span class="hand">that\'s me, in the middle of it</span>';
      }
    }

    document.addEventListener('click', function (e) {
      var b = e.target.closest('[data-view]');
      if (!b) return;
      setView(b.getAttribute('data-view'));
      if (b.hasAttribute('data-scroll')) {
        var top = document.getElementById('map').getBoundingClientRect().top + window.scrollY - 16;
        window.scrollTo({ top: top, behavior: reduced ? 'auto' : 'smooth' });
      }
    });

    var resizeTimer;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () { if ((host.clientWidth < 640) !== narrow) build(); }, 150);
    });

    build();
  });
})();
