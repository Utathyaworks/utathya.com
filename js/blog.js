/* blog.js — the blog list (blog.html) and a single post (post.html?p=slug).
   Entries come from data/blog.js; written posts are Markdown files in posts/. */
(function () {
  'use strict';
  var esc = U.esc, local = /^(localhost|127\.|\[::1\])/.test(location.hostname) || location.protocol === 'file:';
  var byId = {}; (typeof publications !== 'undefined' ? publications : []).forEach(function (p) { byId[p.id] = p; });
  var items = blog.filter(function (b) { return local || !b.draft; }).map(function (b) {
    var p = b.paper && byId[b.paper];
    return Object.assign({ title: p ? p.title : '', summary: p ? p.abstract : '', cover: p && p.image, pub: p }, b);
  }).sort(function (a, b) { return a.date < b.date ? 1 : -1; });
  var MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function date(s) { var d = s.split('-'); return +d[2] + ' ' + MON[+d[1] - 1] + ' ' + d[0]; }
  function postUrl(b) { return 'post.html?p=' + encodeURIComponent(b.slug); }
  function paperLinks(p) {
    return [['paper', 'Read the paper'], ['arxiv', 'arXiv'], ['project', 'Project page'], ['code', 'Code']]
      .filter(function (k) { return p[k[0]]; })
      .map(function (k, i) { return '<a class="btn' + (i ? ' ghost' : '') + '" href="' + esc(p[k[0]]) + '" target="_blank" rel="noopener">' + k[1] + (i ? '' : ' ↗') + '</a>'; }).join('');
  }

  /* ── list page ───────────────────────────── */
  var list = document.getElementById('blog-list');
  if (list) {
    var f = 'all';
    function draw() {
      var shown = items.filter(function (b) { return f === 'all' || b.kind === f; });
      list.innerHTML = shown.length ? shown.map(function (b) {
        var p = b.pub, line = p ? U.lineOf(p) : null;
        var tile = b.cover ? '<img src="' + esc(b.cover) + '" alt="">'
          : p ? '<span class="bt-venue">' + esc(U.venueShort(p.venue)) + '</span><span class="bt-yr">' + p.year + '</span>'
          : '<span class="bt-venue">✎</span>';
        var acts = p ? paperLinks(p) + (b.file ? '<a class="btn ghost" href="' + postUrl(b) + '">My notes on it</a>' : '')
          : '<a class="btn" href="' + postUrl(b) + '">Read the post</a>';
        return '<article class="bcard ' + b.kind + '"' + (line ? ' style="--bc:var(' + line.color + ')"' : '') + '>' +
          '<a class="bt" href="' + (p ? esc(p.paper || p.arxiv || p.project || 'publications.html#' + p.id) : postUrl(b)) + '"' + (p ? ' target="_blank" rel="noopener"' : '') + ' aria-hidden="true" tabindex="-1">' + tile + '</a>' +
          '<div class="bb"><p class="bmeta"><span class="bkind">' + (p ? 'Paper' : 'Post') + '</span>' + (b.draft ? '<span class="bdraft">Draft, local only</span>' : '') +
          '<time>' + date(b.date) + '</time>' + (p ? ' · ' + esc(p.venue) : '') + '</p>' +
          '<h2><a href="' + (p && !b.file ? esc(p.paper || p.arxiv || 'publications.html#' + p.id) : postUrl(b)) + '"' + (p && !b.file ? ' target="_blank" rel="noopener"' : '') + '>' + esc(b.title) + '</a></h2>' +
          (p ? '<p class="bauth">' + esc(p.authors).replace(/Aich U\.?/, '<b>$&</b>') + '</p>' : '') +
          '<p class="bsum">' + esc(b.summary) + '</p>' +
          ((b.tags || []).length ? '<p class="btags">' + b.tags.map(function (t) { return '<span>#' + esc(t) + '</span>'; }).join('') + '</p>' : '') +
          '<p class="bacts">' + acts + '</p></div></article>';
      }).join('') : '<p class="muted">No posts here yet.</p>';
    }
    var seg = document.querySelector('.blog-seg');
    if (seg) seg.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return; f = b.getAttribute('data-f');
      seg.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); draw();
    });
    draw();
  }

  /* ── single post ─────────────────────────── */
  var art = document.getElementById('post');
  if (art) {
    var slug = new URLSearchParams(location.search).get('p'), b = items.filter(function (x) { return x.slug === slug; })[0];
    if (!b || !b.file) { art.innerHTML = '<h1>Post not found</h1><p><a href="blog.html">← All posts</a></p>'; return; }
    document.title = b.title + ' · Utathya Aich';
    var head = '<p class="bmeta"><a href="blog.html">← Blog</a><time>' + date(b.date) + '</time>' + (b.draft ? '<span class="bdraft">Draft, local only</span>' : '') + '</p>' +
      '<h1>' + esc(b.title) + '</h1>' + (b.pub ? '<div class="post-paper"><span>This post is about a paper</span><b>' + esc(b.pub.title) + '</b><i>' + esc(b.pub.venue) + '</i><p class="bacts">' + paperLinks(b.pub) + '</p></div>' : '');
    fetch(b.file).then(function (r) { if (!r.ok) throw 0; return r.text(); })
      .then(function (md) { art.innerHTML = head + '<div class="prose">' + markdown(md.replace(/^# .*\n/, '')) + '</div>'; })
      .catch(function () { art.innerHTML = head + '<p class="muted">This post could not be loaded. (Opening the file directly? Use the local server.)</p>'; });
  }

  /* a small Markdown reader: headings, paragraphs, lists, quotes, code, images, links, bold, italic */
  function inline(s) {
    return esc(s).replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, '<img src="$2" alt="$1" loading="lazy">')
      .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function (m, t, u) { return '<a href="' + u + '"' + (/^https?:/.test(u) ? ' target="_blank" rel="noopener"' : '') + '>' + t + '</a>'; })
      .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<i>$2</i>');
  }
  function markdown(md) {
    var out = [], lines = md.replace(/\r/g, '').split('\n'), i = 0;
    while (i < lines.length) {
      var l = lines[i];
      if (/^```/.test(l)) { var code = []; i++; while (i < lines.length && !/^```/.test(lines[i])) code.push(lines[i++]); i++; out.push('<pre><code>' + esc(code.join('\n')) + '</code></pre>'); continue; }
      var h = l.match(/^(#{1,4})\s+(.*)/); if (h) { var n = Math.min(4, h[1].length + 1); out.push('<h' + n + '>' + inline(h[2]) + '</h' + n + '>'); i++; continue; }
      if (/^\s*([-*]|\d+\.)\s+/.test(l)) {
        var ol = /^\s*\d+\./.test(l), it = [];
        while (i < lines.length && /^\s*([-*]|\d+\.)\s+/.test(lines[i])) {
          var t = lines[i++].replace(/^\s*([-*]|\d+\.)\s+/, '');
          while (i < lines.length && /^\s{2,}\S/.test(lines[i]) && !/^\s*([-*]|\d+\.)\s+/.test(lines[i])) t += ' ' + lines[i++].trim();
          it.push('<li>' + inline(t) + '</li>');
        }
        out.push((ol ? '<ol>' : '<ul>') + it.join('') + (ol ? '</ol>' : '</ul>')); continue;
      }
      if (/^>\s?/.test(l)) { var q = []; while (i < lines.length && /^>\s?/.test(lines[i])) q.push(lines[i++].replace(/^>\s?/, '')); out.push('<blockquote>' + inline(q.join(' ')) + '</blockquote>'); continue; }
      if (!l.trim()) { i++; continue; }
      var para = []; while (i < lines.length && lines[i].trim() && !/^(#{1,4}\s|```|>|\s*([-*]|\d+\.)\s)/.test(lines[i])) para.push(lines[i++]);
      out.push('<p>' + inline(para.join(' ')) + '</p>');
    }
    return out.join('\n');
  }
})();
