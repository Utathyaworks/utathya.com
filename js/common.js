/* common.js — helpers shared by both pages: theme switch, mobile menu, paper helpers. */
(function () {
  'use strict';
  var root = document.documentElement;

  /* light / dark */
  var btn = document.getElementById('mode');
  function isDark() { var t = root.getAttribute('data-theme'); return t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches; }
  function paint() { if (btn) { btn.textContent = isDark() ? '☀' : '☾'; btn.setAttribute('aria-label', isDark() ? 'Switch to light' : 'Switch to dark'); } }
  if (btn) btn.addEventListener('click', function () {
    var t = isDark() ? 'light' : 'dark';
    root.setAttribute('data-theme', t);
    try { localStorage.setItem('theme', t); } catch (e) {}
    paint();
    document.dispatchEvent(new Event('themechange'));
  });
  paint();

  /* mobile menu */
  var nav = document.querySelector('.nav'), burger = document.getElementById('burger');
  if (burger) {
    burger.addEventListener('click', function () { var o = nav.classList.toggle('open'); burger.setAttribute('aria-expanded', o); });
    nav.querySelectorAll('.nav-links a').forEach(function (a) { a.addEventListener('click', function () { nav.classList.remove('open'); burger.setAttribute('aria-expanded', 'false'); }); });
  }

  /* paper helpers */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var LINES = [
    { id: 'clin', label: 'Clinical & medical AI', sub: 'segmentation, EEG, retina', themes: ['clinical'], color: '--c1' },
    { id: 'mm',   label: 'Multimodal & language', sub: 'audio-language, memes, LLMs', themes: ['multimodal', 'language'], color: '--c2' },
    { id: 'doc',  label: 'Documents & benchmarks', sub: 'layout, shared tasks', themes: ['document', 'bench'], color: '--c3' },
    { id: 'less', label: 'Learning with less', sub: 'semi-supervised, efficient', themes: ['lowsup', 'efficient', 'forecast'], color: '--c4' }
  ];
  function lineOf(p) {
    var t = (p.topics || [])[0];
    for (var i = 0; i < LINES.length; i++) if (LINES[i].themes.indexOf(t) >= 0) return LINES[i];
    return LINES[3];
  }
  function citedBy(p) {
    if (typeof citations === 'undefined' || !citations.perPaper) return 0;
    return citations.perPaper[String(p.title).toLowerCase().replace(/[^a-z0-9]+/g, '')] || 0;
  }
  function venueShort(v) {
    var m = String(v).match(/\b(EMNLP|ICONIP|CVPRW|CVPR|CBMS|ICPR|ICME|IJCNLP-AACL|AACL|ICDAR|MIUA|SIPAIM|ComSys|arXiv|CIACON|RAIT|CICBA|NSG|AISC)\b/i);
    if (m) return m[1];
    if (/Knowledge-Based Systems/i.test(v)) return 'KBS';
    if (/Scientific Reports/i.test(v)) return 'Sci. Rep.';
    if (/SN Computer Science/i.test(v)) return 'SN CS';
    if (/Data, Electronics and Computing/i.test(v)) return 'ICDEC';
    if (/Computational Intelligence in Communications/i.test(v)) return 'CICBA';
    if (/Artificial Intelligence and Sustainable/i.test(v)) return 'AISC';
    if (/Advanced Computing, Machine Learning/i.test(v)) return 'ACMLRIT';
    return v.split(/[\s(,]/)[0];
  }
  window.U = { esc: esc, LINES: LINES, lineOf: lineOf, citedBy: citedBy, venueShort: venueShort };
})();

/* sections fade up gently the first time they scroll into view */
(function () {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  var els = document.querySelectorAll('.sec, .side .box, .panel, .svc, #news, .rail');
  document.documentElement.classList.add('reveal-on');
  var io = new IntersectionObserver(function (en) {
    en.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -8% 0px' });
  els.forEach(function (el, i) { el.style.transitionDelay = (el.getBoundingClientRect().top < innerHeight ? Math.min(i, 6) * 70 : 0) + 'ms'; io.observe(el); });
})();
