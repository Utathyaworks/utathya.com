/* pubs.js — the publications table: year column, figure tile, details with links and a BibTeX copy. */
(function () {
  'use strict';
  var esc = U.esc, list = publications.slice().sort(function (a, b) { return b.year - a.year; });
  var body = document.getElementById('pubs'), q = document.getElementById('q'), filter = 'all';

  function isMe(a) { return /^Aich\b/.test(a.trim()); }
  function lead(p) { var a = p.authors.split(',')[0]; return isMe(a) || /Aich U\.\*/.test(p.authors); }
  function authors(p) {
    return p.authors.split(',').map(function (a) { a = a.trim(); return isMe(a) ? '<b>' + esc(a) + '</b>' : esc(a); }).join(', ');
  }

  /* summary + venue chips */
  var counts = {};
  list.forEach(function (p) { var v = U.venueShort(p.venue); counts[v] = (counts[v] || 0) + 1; });
  var ys = list.map(function (p) { return p.year; });
  document.getElementById('pub-sum').textContent = list.length + ' papers, ' + Math.min.apply(null, ys) + '–' + Math.max.apply(null, ys) + '. Newest first.';
  document.getElementById('venues').innerHTML = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; }).slice(0, 12)
    .map(function (v) { return '<li><b>' + esc(v) + '</b>' + (counts[v] > 1 ? ' ×' + counts[v] : '') + '</li>'; }).join('');

  function bib(p) {
    var key = (p.authors.split(',')[0].trim().split(/\s+/)[0] + p.year + (p.title.match(/[A-Za-z]+/) || [''])[0]).toLowerCase();
    var who = p.authors.replace(/\*/g, '').split(',').map(function (a) { a = a.trim().split(/\s+/); return a[0] + ', ' + a.slice(1).join(' '); }).join(' and ');
    var kind = p.type === 'journal' ? 'article' : p.type === 'preprint' ? 'misc' : 'inproceedings';
    var where = p.type === 'journal' ? 'journal' : p.type === 'preprint' ? 'howpublished' : 'booktitle';
    return '@' + kind + '{' + key + ',\n  title = {' + p.title + '},\n  author = {' + who + '},\n  ' + where + ' = {' + p.venue + '},\n  year = {' + p.year + '}\n}';
  }

  function row(p, showYear) {
    var line = U.lineOf(p), pics = p.images && p.images.length ? p.images : p.image ? [p.image] : [];
    var thumb = '<div class="thumb" style="--tc:var(' + line.color + ')">' + (pics.length
      ? '<img src="' + esc(pics[0]) + '" alt="" loading="lazy">'
      : '<div><span class="vn">' + esc(U.venueShort(p.venue)) + '</span><span class="vs">' + esc(line.label) + '</span></div>') + '</div>';
    var links = [];
    if (p.paper) links.push('<a href="' + esc(p.paper) + '" target="_blank" rel="noopener">[paper]</a>');
    if (p.arxiv) links.push('<a href="' + esc(p.arxiv) + '" target="_blank" rel="noopener">[arXiv]</a>');
    if (p.code) links.push('<a href="' + esc(p.code) + '" target="_blank" rel="noopener">[code]</a>');
    if (p.project) links.push('<a href="' + esc(p.project) + '" target="_blank" rel="noopener">[project]</a>');
    links.push('<button type="button" data-bib="' + esc(p.id) + '">[bib]</button>');
    var c = U.citedBy(p);
    var tags = (p.selected ? ' <span class="chip">selected</span>' : '') + (/oral/i.test(p.venue) ? ' <span class="chip">oral</span>' : '') + (p.status === 'under_review' ? ' <span class="chip">under review</span>' : '');
    return '<tr id="' + esc(p.id) + '"><td class="y">' + (showYear ? p.year : '') + '</td><td class="th">' + thumb + '</td><td>' +
      '<p class="pt">' + esc(p.title) + '</p><p class="pa">' + authors(p) + '</p>' +
      '<p class="pv">' + esc(p.venue) + (/\d{4}/.test(p.venue) ? '' : ', ' + p.year) + tags + (c ? ' · <a href="https://scholar.google.com/citations?user=' + encodeURIComponent(citations.scholarId || '') + '" target="_blank" rel="noopener">cited by ' + c + '</a>' : '') + '</p>' +
      '<div class="pl">' + links.join('') + '</div>' +
      (p.abstract ? '<p class="pnote">' + esc(p.abstract) + '</p>' : '') + '</td></tr>';
  }

  function render() {
    var s = q.value.trim().toLowerCase(), last = null;
    var shown = list.filter(function (p) {
      if (filter === 'selected' && !p.selected) return false;
      if (filter === 'first' && !lead(p)) return false;
      return !s || (p.title + ' ' + p.authors + ' ' + p.venue + ' ' + p.year).toLowerCase().indexOf(s) >= 0;
    });
    body.innerHTML = shown.length ? shown.map(function (p) { var h = row(p, p.year !== last); last = p.year; return h; }).join('')
      : '<tr><td colspan="3" class="muted">No papers match.</td></tr>';
  }
  q.addEventListener('input', render);
  document.querySelectorAll('.seg button').forEach(function (b) {
    b.addEventListener('click', function () {
      filter = b.getAttribute('data-f');
      document.querySelectorAll('.seg button').forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
      render();
    });
  });
  body.addEventListener('click', function (e) {
    var b = e.target.closest('[data-bib]'); if (!b) return;
    var p = list.filter(function (x) { return x.id === b.getAttribute('data-bib'); })[0], text = bib(p);
    function toast(m) { var t = document.createElement('div'); t.className = 'toast'; t.textContent = m; document.body.appendChild(t); setTimeout(function () { t.remove(); }, 1600); }
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(function () { toast('BibTeX copied'); }, function () { prompt('Copy the BibTeX:', text); });
    else prompt('Copy the BibTeX:', text);
  });
  render();

  /* arriving from the research map: scroll to the paper and flash it */
  if (location.hash) {
    var tr = document.getElementById(location.hash.slice(1));
    if (tr) { tr.scrollIntoView({ block: 'center' }); tr.classList.add('flash'); setTimeout(function () { tr.classList.remove('flash'); }, 1800); }
  }
})();
