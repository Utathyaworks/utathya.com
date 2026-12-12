/* avail.js — my week, drawn from data/availability.js (busy start/end times only, no event details).
   Shows available hours, busy blocks and free time in Abu Dhabi time, this week and next.
   A visitor picks 15 or 30 minutes, clicks a free time and sends a request (once, or repeating).
   With BOOKING set, the request goes to my Apps Script (tools/booking.gs), which emails me
   Approve / Decline links; approving adds it to my calendar and invites them. Without it, the
   request opens an email that carries a one-click "add to Google Calendar" link. */
(function () {
  'use strict';
  var host = document.getElementById('avail');
  if (!host || typeof availability === 'undefined') return;
  var BOOKING = 'https://script.google.com/macros/s/AKfycbyhTbA4xcbNmQgU43LF56i_62m0CA785yyGt5xHnZtmA4tkCG4sROFdz7CVWNYegF7e/exec';                                   /* Apps Script web-app URL, once deployed */
  var A = availability, TZ = A.tz || 'Asia/Dubai', MAIL = 'Utathya.Aich@mbzuai.ac.ae';
  /* available hours: one or more blocks a day, e.g. 08:00-16:00 and 19:00-23:00 (Abu Dhabi time) */
  var WORK = A.work || { days: [1, 2, 3, 4, 5, 6, 0], blocks: [[8, 16], [19, 23]] };
  if (!WORK.blocks) WORK.blocks = [[WORK.start, WORK.end]];
  var SNAP = 15, WS = WORK.blocks[0][0], WE = WORK.blocks[WORK.blocks.length - 1][1], H0 = WS - 1, H1 = Math.min(24, WE + 1);
  function inWork(m0, m1) { return WORK.blocks.some(function (b) { return m0 >= b[0] * 60 && m1 <= b[1] * 60; }); }
  var busy = (A.busy || []).map(function (b) { return [Date.parse(b[0]), Date.parse(b[1])]; }), fileBusy = busy.slice();
  var DAY = 864e5, week = 0, dur = 30, sel = null, MAXW = 52, calOpen = false, calMonth = 0;
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var thisYear = new Date().getFullYear();
  /* keep the month picker on the month of the week being shown */
  function syncMonth() {
    var p = parts(Date.now()), d = new Date(monday0() + week * 7 * DAY + 3 * DAY);
    calMonth = Math.max(0, Math.min(12, (d.getUTCFullYear() - p.year) * 12 + d.getUTCMonth() - (p.month - 1)));
  }

  var fmt = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  function parts(t) { var o = {}; fmt.formatToParts(new Date(t)).forEach(function (p) { if (p.type !== 'literal') o[p.type] = +p.value; }); return o; }
  function offset(t) { var p = parts(t); return Date.UTC(p.year, p.month - 1, p.day, p.hour % 24, p.minute) - Math.floor(t / 6e4) * 6e4; }
  function at(base, mins) { var g = base + mins * 6e4; return g - offset(g); }      /* base = UTC midnight of a tz-local date */
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  function hm(m) { return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); }
  function clock(t) { var p = parts(t); return hm((p.hour % 24) * 60 + p.minute); }      /* time of day in Abu Dhabi */
  function local(t) { return new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var tzName = TZ === 'Asia/Dubai' ? 'Abu Dhabi time' : TZ.replace('_', ' ') + ' time', tzLabel = tzName + (TZ === 'Asia/Dubai' ? ' (GMT+4)' : '');
  var sameTz = offset(Date.now()) === -new Date().getTimezoneOffset() * 6e4;
  var REPEAT = { '': 'Just once', W1: 'Every week', W2: 'Every 2 weeks', M1: 'Every month' };

  function days(off) {
    var p = parts(Date.now()), today = Date.UTC(p.year, p.month - 1, p.day), wd = new Date(today).getUTCDay();
    var monday = today - ((wd + 6) % 7) * DAY + off * 7 * DAY;
    return WORK.days.map(function (k) {
      var b = monday + ((k + 6) % 7) * DAY, d = new Date(b);
      return { base: b, label: WD[d.getUTCDay()], num: d.getUTCDate(), mon: MON[d.getUTCMonth()], yr: d.getUTCFullYear(), today: b === today };
    });
  }
  function ago(t) {
    var m = Math.round((Date.now() - t) / 6e4);
    return m < 2 ? 'just now' : m < 90 ? m + ' min ago' : m < 48 * 60 ? Math.round(m / 60) + ' h ago' : Math.round(m / 1440) + ' days ago';
  }
  function clash(s, e) { return busy.some(function (b) { return b[0] < e && b[1] > s; }); }

  function render() {
    var ds = days(week), now = Date.now(), PX = innerWidth < 600 ? 28 : 32, span = (H1 - H0) * 60;
    var a = ds[0], z = ds[ds.length - 1];
    var range = a.num + (a.mon !== z.mon ? ' ' + a.mon : '') + ' – ' + z.num + ' ' + z.mon;
    var h = '<div class="av-bar"><button type="button" class="av-nav" data-w="-1" aria-label="Previous week"' + (week ? '' : ' disabled') + '>‹</button>' +
      '<b>' + (week === 0 ? 'This week' : week === 1 ? 'Next week' : 'Week of') + ' <span>' + range + (z.yr !== thisYear ? ' ' + z.yr : '') + '</span></b>' +
      '<button type="button" class="av-nav" data-w="1" aria-label="Next week"' + (week < MAXW ? '' : ' disabled') + '>›</button>' +
      '<button type="button" class="av-cal-btn" aria-expanded="' + calOpen + '">📅 Pick a date</button>' +
      (week ? '<button type="button" class="av-today">Today</button>' : '') +
      '<span class="av-dur" role="group" aria-label="Meeting length">' + [15, 30].map(function (m) { return '<button type="button" data-d="' + m + '" aria-pressed="' + (m === dur) + '">' + m + ' min</button>'; }).join('') + '</span></div>';
    if (calOpen) h += monthHtml();
    h += '<div class="av-grid" style="--n:' + ds.length + '"><div></div>';
    ds.forEach(function (d) { h += '<div class="av-day' + (d.today ? ' is-today' : '') + '">' + d.label + ' <b>' + d.num + '</b></div>'; });
    h += '<div class="av-hours" style="height:' + (H1 - H0) * PX + 'px">';
    for (var hr = H0 + 1; hr < H1; hr++) h += '<span style="top:' + (hr - H0) * PX + 'px">' + hm(hr * 60) + '</span>';
    h += '</div>';
    ds.forEach(function (d, i) {
      var t0 = at(d.base, H0 * 60), t1 = at(d.base, H1 * 60);
      function y(t) { return Math.max(0, Math.min(span, (t - t0) / 6e4)) / 60 * PX; }
      h += '<div class="av-col" data-i="' + i + '" style="height:' + (H1 - H0) * PX + 'px;background-size:100% ' + PX + 'px">';
      WORK.blocks.forEach(function (wb) { h += '<div class="av-work" style="top:' + (wb[0] - H0) * PX + 'px;height:' + (wb[1] - wb[0]) * PX + 'px;background-size:100% ' + PX + 'px"></div>'; });
      if (now > t0) h += '<div class="av-past" style="height:' + y(now) + 'px"></div>';
      busy.forEach(function (b) {
        if (b[1] <= t0 || b[0] >= t1) return;
        var top = y(b[0]), ht = y(b[1]) - top;
        var span2 = b[1] - b[0] >= DAY ? 'all day' : clock(b[0]) + '–' + clock(b[1]);
        h += '<div class="av-busy" data-t="Busy ' + span2 + '" style="top:' + top + 'px;height:' + Math.max(3, ht - 1) + 'px">' + (ht >= 16 ? '<span>Busy</span>' : '') + '</div>';
      });
      if (now > t0 && now < t1) h += '<div class="av-now" style="top:' + y(now) + 'px"></div>';
      h += '</div>';
    });
    h += '</div><p class="av-key"><i class="k-free"></i>Free (my available hours): click to ask for a meeting <i class="k-busy"></i>Busy <i class="k-off"></i>Not available</p><div class="av-pop" hidden></div>';
    host.innerHTML = h;
    var note = document.getElementById('av-note');
    if (note) note.textContent = tzLabel + (A.updated ? ' · synced ' + ago(Date.parse(A.updated)) : '') + (A.sample ? ' · sample data' : '');
  }

  /* month picker: up to a year ahead; days with something on get a dot; a click jumps to that week */
  function monday0() { var p = parts(Date.now()), t = Date.UTC(p.year, p.month - 1, p.day); return t - ((new Date(t).getUTCDay() + 6) % 7) * DAY; }
  function monthHtml() {
    var p = parts(Date.now()), today = Date.UTC(p.year, p.month - 1, p.day), first = Date.UTC(p.year, p.month - 1 + calMonth, 1), fd = new Date(first);
    var last = today + 365 * DAY, m0 = monday0(), wkStart = m0 + week * 7 * DAY;
    var h = '<div class="av-month"><div class="av-mhead"><button type="button" class="av-mnav" data-m="-1"' + (calMonth ? '' : ' disabled') + ' aria-label="Previous month">‹</button>' +
      '<b>' + MONTHS[fd.getUTCMonth()] + ' ' + fd.getUTCFullYear() + '</b><button type="button" class="av-mnav" data-m="1"' + (calMonth < 12 ? '' : ' disabled') + ' aria-label="Next month">›</button></div>' +
      '<div class="av-mgrid">' + ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map(function (x) { return '<i>' + x + '</i>'; }).join('');
    var lead = (fd.getUTCDay() + 6) % 7, n = new Date(Date.UTC(fd.getUTCFullYear(), fd.getUTCMonth() + 1, 0)).getUTCDate();
    for (var i = 0; i < lead; i++) h += '<span></span>';
    for (var dnum = 1; dnum <= n; dnum++) {
      var b = first + (dnum - 1) * DAY, t0 = at(b, 0), t1 = at(b, 24 * 60);
      var off = b < today || b > last, has = busy.some(function (x) { return x[0] < t1 && x[1] > t0; });
      var cls = (b === today ? ' is-today' : '') + (b >= wkStart && b < wkStart + 7 * DAY ? ' in-week' : '') + (has ? ' has' : '');
      h += off ? '<span class="off">' + dnum + '</span>' : '<button type="button" class="av-mday' + cls + '" data-day="' + b + '"' + (has ? ' title="Something on this day"' : '') + '>' + dnum + '</button>';
    }
    return h + '</div><p class="av-mkey"><i></i> something on that day · pick any day up to a year ahead</p></div>';
  }

  /* occurrences of a repeating request (only to check them against my busy times) */
  function series(s, rep, n) {
    if (!rep) return [s];
    var out = [], step = rep === 'W1' ? 7 : rep === 'W2' ? 14 : 0;
    for (var i = 0; i < n; i++) {
      if (step) out.push(s + i * step * DAY);
      else { var d = new Date(s); d.setUTCMonth(d.getUTCMonth() + i); out.push(+d); }
    }
    return out;
  }
  function gcal(r) {
    function z(t) { return new Date(t).toISOString().replace(/[-:]|\.\d{3}/g, ''); }
    var rule = r.repeat ? '&recur=' + encodeURIComponent('RRULE:FREQ=' + (r.repeat[0] === 'W' ? 'WEEKLY' : 'MONTHLY') + ';INTERVAL=' + r.repeat[1] + ';COUNT=' + r.count) : '';
    return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent('Call with Utathya Aich') +
      '&dates=' + z(r.start) + '/' + z(r.end) + '&details=' + encodeURIComponent(r.topic || '') + '&add=' + encodeURIComponent(r.email) + rule;
  }

  function pick(col, ev) {
    var d = days(week)[+col.getAttribute('data-i')], r = col.getBoundingClientRect(), PX = r.height / (H1 - H0);
    var mins = H0 * 60 + Math.floor((ev.clientY - r.top) / PX * 60 / SNAP) * SNAP;
    var s = at(d.base, mins), e = s + dur * 6e4, pop = host.querySelector('.av-pop');
    host.querySelectorAll('.av-sel').forEach(function (x) { x.remove(); });
    var why = !inWork(mins, mins + dur) ? 'Outside my available hours (' + WORK.blocks.map(function (b) { return hm(b[0] * 60) + '–' + hm(b[1] * 60); }).join(' and ') + ').'
      : s < Date.now() + 2 * 36e5 ? 'That time has passed or is too soon.'
      : clash(s, e) ? 'I’m busy then (' + busy.filter(function (b) { return b[0] < e && b[1] > s; }).map(function (b) { return clock(b[0]) + '–' + clock(b[1]); }).join(', ') + '). Try a free time.' : '';
    var when = d.label + ' ' + d.num + ' ' + d.mon + ', ' + hm(mins) + '–' + hm(mins + dur);
    var g = document.createElement('div'); g.className = 'av-sel' + (why ? ' no' : '');
    g.style.cssText = 'top:' + (mins / 60 - H0) * PX + 'px;height:' + dur / 60 * PX + 'px'; col.appendChild(g);
    pop.innerHTML = '<button type="button" class="av-x" aria-label="Close">×</button><b>' + when + '</b><span class="av-tz">' + tzName +
      (sameTz ? '' : ' · ' + local(s) + '–' + local(e) + ' yours') + '</span>' +
      (why ? '<p>' + why + '</p>' :
      '<form class="av-form">' +
        '<label>Name<input name="name" required autocomplete="name"></label>' +
        '<label>Email<input name="email" type="email" required autocomplete="email"></label>' +
        '<label>What about<input name="topic" placeholder="PhD, a paper, collaboration…"></label>' +
        '<div class="av-row"><label>Repeat<select name="repeat">' + Object.keys(REPEAT).map(function (k) { return '<option value="' + k + '">' + REPEAT[k] + '</option>'; }).join('') + '</select></label>' +
        '<label class="av-n" hidden>How many times?<input name="count" type="number" min="2" max="52" value="4" inputmode="numeric"></label></div>' +
        '<p class="av-last" hidden></p>' +
        '<input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">' +
        '<p class="av-warn" hidden></p>' +
        '<button class="btn" type="submit">Send request</button>' +
        '<p class="av-small">I’ll look at it and, once I approve, it goes onto both our calendars with a meeting link.</p>' +
      '</form>');
    var hr = host.getBoundingClientRect(), W = Math.min(270, hr.width), left = r.left - hr.left + r.width / 2 - W / 2;
    pop.style.width = W + 'px';
    pop.style.left = Math.max(0, Math.min(hr.width - W, left)) + 'px';
    pop.style.top = (r.top - hr.top + (mins + dur) / 60 * PX - H0 * PX + 6) + 'px';
    pop.hidden = false; sel = { s: s, e: e, when: when };
    var f = pop.querySelector('form'); if (!f) return;
    function check(typing) {
      var rep = f.repeat.value, n = Math.max(2, Math.min(rep === 'M1' ? 12 : rep === 'W2' ? 26 : 52, Math.round(+f.count.value) || 2));
      if (rep && !typing && String(n) !== f.count.value) f.count.value = n;   /* keep it within a year */
      var occ = series(s, rep, n), bad = occ.filter(function (t, i) { return i && clash(t, t + dur * 6e4); });
      f.querySelector('.av-n').hidden = !rep;
      var lastP = f.querySelector('.av-last'); lastP.hidden = !rep;
      if (rep) { var ld = new Date(occ[occ.length - 1] + offset(occ[occ.length - 1])); lastP.textContent = n + ' meetings, the last on ' + WD[ld.getUTCDay()] + ' ' + ld.getUTCDate() + ' ' + MON[ld.getUTCMonth()] + ' ' + ld.getUTCFullYear() + '.'; }
      var w = f.querySelector('.av-warn'); w.hidden = !bad.length;
      if (bad.length) w.textContent = 'Heads-up: I’m already busy on ' + bad.length + ' of these dates. Send anyway and I’ll suggest another time.';
    }
    f.addEventListener('change', function () { check(false); });
    f.count.addEventListener('input', function () { if (f.count.value) check(true); });
    f.addEventListener('submit', function (e2) { e2.preventDefault(); send(f); });
    setTimeout(function () { f.name.focus({ preventScroll: true }); }, 30);
  }

  function send(f) {
    if (f.website.value) return;                                     /* bots fill the hidden field */
    var r = { name: f.name.value.trim(), email: f.email.value.trim(), topic: f.topic.value.trim(), start: new Date(sel.s).toISOString(), end: new Date(sel.e).toISOString(),
      minutes: dur, repeat: f.repeat.value, count: f.repeat.value ? Math.max(2, Math.min(f.repeat.value === 'M1' ? 12 : f.repeat.value === 'W2' ? 26 : 52, Math.round(+f.count.value) || 2)) : 1, when: sel.when + ' (' + tzName + ')', tz: Intl.DateTimeFormat().resolvedOptions().timeZone };
    var pop = host.querySelector('.av-pop'), rep = r.repeat ? ', ' + REPEAT[r.repeat].toLowerCase() + ' × ' + r.count : '';
    function done(msg) { pop.innerHTML = '<button type="button" class="av-x" aria-label="Close">×</button><b>Request sent ✓</b><p>' + msg + '</p>'; }
    if (BOOKING) {
      f.querySelector('button[type=submit]').disabled = true;
      fetch(BOOKING, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(r) })
        .then(function () { done('Thanks, ' + esc(r.name.split(' ')[0]) + '. You’ll get a calendar invite at ' + esc(r.email) + ' once I approve ' + esc(r.when) + esc(rep) + '.'); })
        .catch(function () { mail(r, rep); });
    } else { mail(r, rep); done('Your email app should have opened with the request. Just press send.'); }
  }
  function mail(r, rep) {
    var body = 'Hi Utathya,\n\nI’d like to meet: ' + r.when + rep + ', ' + r.minutes + ' min.\n' + (r.topic ? 'About: ' + r.topic + '\n' : '') +
      '\n' + r.name + '\n\n— — —\nTo approve, open this link: it adds the meeting to your Google Calendar and invites ' + r.email + ':\n' + gcal(r);
    location.href = 'mailto:' + MAIL + '?subject=' + encodeURIComponent('Meeting request: ' + r.when + rep) + '&body=' + encodeURIComponent(body);
  }
  function unpick() { sel = null; host.querySelectorAll('.av-sel').forEach(function (x) { x.remove(); }); var p = host.querySelector('.av-pop'); if (p) p.hidden = true; }

  host.addEventListener('click', function (e) {
    var b = e.target.closest('.av-nav'); if (b) { week = Math.max(0, Math.min(MAXW, week + +b.getAttribute('data-w'))); syncMonth(); unpick(); render(); return; }
    if (e.target.closest('.av-cal-btn')) { calOpen = !calOpen; syncMonth(); unpick(); render(); return; }
    if (e.target.closest('.av-today')) { week = 0; syncMonth(); unpick(); render(); return; }
    var mn = e.target.closest('.av-mnav'); if (mn) { calMonth = Math.max(0, Math.min(12, calMonth + +mn.getAttribute('data-m'))); render(); return; }
    var md = e.target.closest('[data-day]'); if (md) { week = Math.max(0, Math.min(MAXW, Math.floor((+md.getAttribute('data-day') - monday0()) / (7 * DAY)))); calOpen = false; unpick(); render(); return; }
    var dd = e.target.closest('[data-d]'); if (dd) { dur = +dd.getAttribute('data-d'); unpick(); render(); return; }
    if (e.target.closest('.av-x')) { unpick(); return; }
    if (e.target.closest('.av-pop')) return;
    var col = e.target.closest('.av-col'); if (col) pick(col, e); else unpick();
  });
  document.addEventListener('click', function (e) { if (sel && !host.contains(e.target)) unpick(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') unpick(); });
  /* hovering a busy block shows from when to when */
  var tip = document.createElement('div'); tip.className = 'av-tip'; tip.hidden = true; host.appendChild(tip);
  host.addEventListener('mouseover', function (e) {
    var b = e.target.closest('.av-busy'); if (!b) { tip.hidden = true; return; }
    if (!host.contains(tip)) host.appendChild(tip);
    var r = b.getBoundingClientRect(), hr = host.getBoundingClientRect();
    tip.textContent = b.getAttribute('data-t'); tip.hidden = false;
    tip.style.left = Math.max(0, Math.min(hr.width - tip.offsetWidth, r.left - hr.left + r.width / 2 - tip.offsetWidth / 2)) + 'px';
    tip.style.top = (r.top - hr.top - tip.offsetHeight - 6) + 'px';
  });
  host.addEventListener('mouseleave', function () { tip.hidden = true; });
  var lastW = innerWidth, tm;
  addEventListener('resize', function () { if (innerWidth === lastW) return; lastW = innerWidth; clearTimeout(tm); tm = setTimeout(function () { unpick(); render(); }, 150); });
  /* if this week's available time is over, open on next week */
  (function () { var ds = days(0), last = ds[ds.length - 1]; if (Date.now() > at(last.base, WE * 60)) week = 1; })();
  render();
  /* live busy times straight from my calendars (via the Apps Script); the hourly file is the fallback */
  function live() {
    if (!BOOKING) return;
    fetch(BOOKING + '?busy=1').then(function (r) { return r.json(); }).then(function (d) {
      if (!d || !d.busy) return;
      /* Inside the live window: live Google times + Outlook from the file (no stale Google copies).
         Outside it (further ahead): everything from the file. */
      var lf = Date.parse(d.from || '') || Date.parse(d.updated) - 7 * DAY, lt = Date.parse(d.to || '') || Date.parse(d.updated) + 15 * DAY;
      var outlook = (A.outlook || []).map(function (b) { return [Date.parse(b[0]), Date.parse(b[1])]; });
      var keep = A.outlook ? fileBusy.filter(function (b) { return b[1] <= lf || b[0] >= lt; }) : fileBusy;
      var all = keep.concat(outlook, d.busy.map(function (b) { return [Date.parse(b[0]), Date.parse(b[1])]; })).sort(function (a, b) { return a[0] - b[0]; });
      busy = [];
      all.forEach(function (b) { var l = busy[busy.length - 1]; if (l && b[0] <= l[1]) l[1] = Math.max(l[1], b[1]); else busy.push(b.slice()); });
      A.updated = d.updated; A.sample = false;
      if (!sel) render();
    }).catch(function () {});
  }
  live();
  setInterval(function () { if (!sel) render(); }, 5 * 6e4);
  setInterval(live, 5 * 6e4);
})();
