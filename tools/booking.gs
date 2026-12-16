/* booking.gs — meeting requests from utathya.com, approved by me before anything is booked.
   Runs as a Google Apps Script web app under my own Google account (free, nothing else to host).

   What it does
   • A visitor sends a request from the site → saved as "pending", and I get an email with
     Approve / Decline buttons and a link to my requests page.
   • Approve → the meeting (or repeating series) goes into my Google Calendar with a Meet link,
     and the visitor gets the invite, so it is on both calendars.
   • Decline → the visitor gets a polite note (I can add a short message).
   • Remove → takes an approved meeting (the whole series) off both calendars; Google sends the
     visitor the cancellation (again with an optional message from me).
   • My requests page (link in every email) lists everything pending and approved, with buttons.
   • Every email link opens a page with a button first, so mail scanners that open links can never
     approve, decline or remove anything on their own.
   • ?busy=1 gives the site my live busy times (start/end only).

   Set up (5 minutes)
   1. script.google.com → New project, paste this file, save.
   2. Services (+) → add "Google Calendar API".
   3. Deploy → New deployment → type "Web app". Execute as: Me. Who has access: Anyone.
      Deploy, allow the permissions it asks for (calendar, email), copy the web-app URL.
   4. Put that URL in js/avail.js as BOOKING = '...'.
   5. Run the function "showMyLink" once from the editor: it emails me the link to my requests page. */

var TZ = 'Asia/Dubai';
/* My MBZUAI address.
   • Meeting invites come from the Gmail account that runs this script and say they are sent on behalf
     of my MBZUAI address; the MBZUAI address is invited too, so meetings land in my Outlook calendar.
   • Emails (decline / cancel) are signed with MBZUAI, replies go to my MBZUAI address, and it gets a copy. */
var WORK_EMAIL = 'Utathya.Aich@mbzuai.ac.ae';
var SIGN = '\n\n—\nUtathya Aich\nResearch Engineer, MBZUAI\n' + WORK_EMAIL;
var MAIL = { replyTo: WORK_EMAIL, cc: WORK_EMAIL, name: 'Utathya Aich (MBZUAI)' };
function onBehalf() { return 'Invite sent by ' + owner() + ' on behalf of Utathya Aich (' + WORK_EMAIL + ').'; }
var REPEAT = { '': 'once', W1: 'every week', W2: 'every 2 weeks', M1: 'every month' };

function owner() { return Session.getEffectiveUser().getEmail(); }
function store() { return PropertiesService.getScriptProperties(); }
function base() { return ScriptApp.getService().getUrl(); }
function adminKey() { var k = store().getProperty('admin'); if (!k) { k = Utilities.getUuid(); store().setProperty('admin', k); } return k; }
function dashUrl() { return base() + '?admin=' + adminKey(); }
function linkFor(a, r) { return base() + '?a=' + a + '&id=' + r.id + '&k=' + r.key; }
function showMyLink() { MailApp.sendEmail(owner(), 'Your meeting requests page', 'Bookmark this (keep it private):\n' + dashUrl()); }

/* ── requests come in from the site (JSON), or a button on one of my pages is pressed (form) ── */
function doPost(e) {
  if (e.parameter && e.parameter.a) return act(e.parameter);
  var r = JSON.parse(e.postData.contents);
  if (r.website) return out('ok');                                       // honeypot
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(r.email || '') || !r.name || !r.start) return out('bad request');
  var start = new Date(r.start), end = new Date(r.end);
  if (isNaN(start) || end <= start || end - start > 60 * 6e4 || start < new Date()) return out('bad time');
  r = { id: Utilities.getUuid(), key: Utilities.getUuid(), name: String(r.name).slice(0, 80), email: String(r.email).slice(0, 120),
        topic: String(r.topic || '').slice(0, 300), start: r.start, end: r.end, minutes: r.minutes, repeat: REPEAT[r.repeat] !== undefined ? r.repeat : '',
        count: Math.max(1, Math.min(r.repeat === 'M1' ? 12 : r.repeat === 'W2' ? 26 : 52, +r.count || 1)), when: String(r.when).slice(0, 80), tz: String(r.tz || '').slice(0, 60), status: 'pending', at: new Date().toISOString() };
  if (!r.repeat) r.count = 1;
  save(r);
  var clashes = clashCount(r);
  MailApp.sendEmail({
    to: owner(), replyTo: r.email, name: 'utathya.com',
    subject: 'Meeting request: ' + r.name + ', ' + r.when + repText(r),
    htmlBody: summary(r) +
      '<p>' + (clashes ? '⚠ Clashes with your calendar on ' + clashes + ' of ' + r.count + ' date(s).' : 'No clashes with your calendar.') + '</p>' +
      '<p>' + btnLink(linkFor('yes', r), 'Approve', '#1f5e57') + ' &nbsp; ' + btnLink(linkFor('no', r), 'Decline', '#a3543b') + '</p>' +
      '<p style="color:#666;font-size:13px">All requests: <a href="' + dashUrl() + '">my requests page</a></p>'
  });
  return out('ok');
}

function doGet(e) {
  var p = e.parameter;
  if (p.busy) return ContentService.createTextOutput(busyNow()).setMimeType(ContentService.MimeType.JSON);
  if (p.admin) return p.admin === adminKey() ? dashboard() : page('Not found', '<p>This link is not valid.</p>');
  if (p.a && p.id) {                       /* a link from an email: show what will happen, with a button */
    var r = load(p.id);
    if (!r || r.key !== p.k) return page('Not found', '<p>This request was already handled, or the link is wrong.</p>' + backLink());
    if (p.a === 'yes' && r.status !== 'pending') return page('Already approved', summary(r) + '<p>This meeting is already approved.</p>' + form('remove', r, 'Remove from both calendars', '#a3543b', true) + backLink());
    if (p.a === 'no' && r.status !== 'pending') return page('Already handled', summary(r) + backLink());
    var label = { yes: 'Approve and add to both calendars', no: 'Decline', remove: 'Remove from both calendars' }[p.a];
    if (!label) return page('Not found', '<p>Unknown action.</p>');
    return page(p.a === 'yes' ? 'Approve this meeting?' : p.a === 'no' ? 'Decline this request?' : 'Remove this meeting?',
      summary(r) + form(p.a, r, label, p.a === 'yes' ? '#1f5e57' : '#a3543b', p.a !== 'yes') + backLink());
  }
  return page('Meeting requests', '<p>Nothing to see here.</p>');
}

/* ── the three actions ───────────────────── */
function act(p) {
  var r = load(p.id);
  if (!r || r.key !== p.k) return page('Not found', '<p>This request was already handled, or the link is wrong.</p>' + backLink());
  var note = String(p.note || '').trim().slice(0, 1000);

  if (p.a === 'yes') {
    if (r.status !== 'pending') return page('Already approved', summary(r) + backLink());
    if (new Date(r.start) < new Date()) return page('Too late', summary(r) + '<p>This time has already passed. Decline it instead, or ask them for a new time.</p>' + form('no', r, 'Decline', '#a3543b', true) + backLink());
    var ev = {
      summary: 'Call with Utathya Aich', description: 'With: ' + r.name + ' (' + r.email + ')\n' + (r.topic ? 'About: ' + r.topic + '\n' : '') + '\nBooked from utathya.com\n\n' + onBehalf(),
      start: { dateTime: r.start, timeZone: TZ }, end: { dateTime: r.end, timeZone: TZ },
      attendees: [{ email: r.email }, { email: WORK_EMAIL, responseStatus: 'accepted' }],   /* → also in my Outlook calendar */
      conferenceData: { createRequest: { requestId: r.id, conferenceSolutionKey: { type: 'hangoutsMeet' } } }
    };
    if (r.repeat) ev.recurrence = ['RRULE:FREQ=' + (r.repeat[0] === 'W' ? 'WEEKLY' : 'MONTHLY') + ';INTERVAL=' + r.repeat[1] + ';COUNT=' + r.count];
    var made = Calendar.Events.insert(ev, 'primary', { conferenceDataVersion: 1, sendUpdates: 'all' });
    r.status = 'approved'; r.eventId = made.id; r.meet = made.hangoutLink || ''; save(r);
    CacheService.getScriptCache().remove('busy');
    return page('Approved ✓', summary(r) + '<p>It is in your Google calendar, your MBZUAI (Outlook) calendar has been invited, and ' + esc(r.name) + ' has been sent the invite' + (r.meet ? ' with a Meet link' : '') + '.</p>' +
      '<p style="margin-top:1.4rem;color:#666">Changed your mind later?</p>' + form('remove', r, 'Remove from both calendars', '#a3543b', true) + backLink());
  }

  if (p.a === 'no') {
    if (r.status !== 'pending') return page('Already handled', summary(r) + backLink());
    if (!note) return page('Reason needed', summary(r) + '<p>Please write a short reason; it goes in the email to ' + esc(r.name) + '.</p>' + form('no', r, 'Decline', '#a3543b', true) + backLink());
    MailApp.sendEmail(r.email, 'Meeting cancelled: ' + r.when + repText(r),
      'Hi ' + r.name.split(' ')[0] + ',\n\nThank you for your request. I’m sorry, I can’t make our meeting on ' + r.when + repText(r) + '.\n\n' +
      'Reason: ' + note + '\n\nYou can pick another time at https://utathya.com/meet.html, or just reply to this email.\n\nBest,\nUtathya' + SIGN, MAIL);
    drop(r);
    return page('Declined', '<p>' + esc(r.name) + ' has been sent “Meeting cancelled” with your reason.</p>' + backLink());
  }

  if (p.a === 'remove') {
    if (r.status !== 'approved') return page('Not approved', '<p>Only approved meetings can be removed.</p>' + backLink());
    try { Calendar.Events.remove('primary', r.eventId, { sendUpdates: 'all' }); } catch (err) { /* already deleted in the calendar */ }
    if (note) MailApp.sendEmail(r.email, 'Meeting cancelled: ' + r.when + (r.repeat ? ' (whole series)' : ''),
      'Hi ' + r.name.split(' ')[0] + ',\n\nI’m sorry, I’ve had to cancel our meeting' + (r.repeat ? ' series' : '') + ' on ' + r.when + '.\n\nReason: ' + note +
      '\n\nYou can pick a new time at https://utathya.com/meet.html, or just reply to this email.\n\nBest,\nUtathya' + SIGN, MAIL);
    drop(r);
    CacheService.getScriptCache().remove('busy');
    return page('Removed', '<p>The meeting' + (r.repeat ? ' series' : '') + ' with ' + esc(r.name) + ' is off both calendars. Google has sent them the cancellation' + (note ? ', and your message' : '') + '.</p>' + backLink());
  }
  return page('Not found', '<p>Unknown action.</p>');
}

/* ── my requests page ────────────────────── */
function dashboard() {
  var all = list(), now = new Date();
  all.forEach(function (r) { if (r.status === 'approved' && lastEnd(r) < now) drop(r); });           // tidy up finished ones
  all = list();
  var pend = all.filter(function (r) { return r.status === 'pending'; }), ok = all.filter(function (r) { return r.status === 'approved'; });
  function row(r, acts) { return '<div class="card">' + summary(r) + '<div class="acts">' + acts + '</div></div>'; }
  return page('Meeting requests',
    '<h2>Waiting for you (' + pend.length + ')</h2>' + (pend.length ? pend.map(function (r) {
      return row(r, form('yes', r, 'Approve', '#1f5e57') + form('no', r, 'Decline', '#a3543b', true));
    }).join('') : '<p class="muted">Nothing waiting.</p>') +
    '<h2>Approved (' + ok.length + ')</h2>' + (ok.length ? ok.map(function (r) {
      return row(r, form('remove', r, 'Remove from both calendars', '#a3543b', true));
    }).join('') : '<p class="muted">No upcoming approved meetings.</p>'));
}

/* ── helpers ─────────────────────────────── */
function save(r) { store().setProperty('req_' + r.id, JSON.stringify(r)); }
function load(id) { var raw = store().getProperty('req_' + id); return raw ? JSON.parse(raw) : null; }
function drop(r) { store().deleteProperty('req_' + r.id); }
function list() {
  var p = store().getProperties();
  return Object.keys(p).filter(function (k) { return k.indexOf('req_') === 0; }).map(function (k) { return JSON.parse(p[k]); })
    .sort(function (a, b) { return a.start < b.start ? -1 : 1; });
}
function occurrences(r) {
  var s = new Date(r.start), out = [];
  for (var i = 0; i < (r.repeat ? r.count : 1); i++) {
    var d = new Date(s);
    if (r.repeat === 'M1') d.setMonth(d.getMonth() + i); else d.setDate(d.getDate() + i * (r.repeat === 'W2' ? 14 : 7));
    out.push(d);
  }
  return out;
}
function lastEnd(r) { var o = occurrences(r); return new Date(+o[o.length - 1] + (new Date(r.end) - new Date(r.start))); }
function clashCount(r) {
  var len = new Date(r.end) - new Date(r.start), cal = CalendarApp.getDefaultCalendar();
  return occurrences(r).filter(function (s) { return cal.getEvents(s, new Date(+s + len)).length; }).length;
}
function repText(r) { return r.repeat ? ', ' + REPEAT[r.repeat] + ' × ' + r.count : ''; }
function summary(r) {
  return '<p><b>' + esc(r.name) + '</b> &lt;' + esc(r.email) + '&gt;<br>' + r.minutes + ' min, ' + esc(r.when) + esc(repText(r)) +
    (r.topic ? '<br>About: ' + esc(r.topic) : '') + (r.tz ? '<br><span class="muted">Their time zone: ' + esc(r.tz) + '</span>' : '') +
    (r.meet ? '<br><a href="' + esc(r.meet) + '">Meet link</a>' : '') + '</p>';
}
function form(a, r, label, colour, withNote) {
  return '<form method="post" action="' + base() + '" target="_top">' +
    '<input type="hidden" name="a" value="' + a + '"><input type="hidden" name="id" value="' + r.id + '"><input type="hidden" name="k" value="' + r.key + '">' +
    (withNote ? (a === 'no'
      ? '<label style="font-size:13px;font-weight:600">Reason (sent to ' + esc(r.name.split(' ')[0]) + ')<textarea name="note" rows="2" required placeholder="e.g. I’m travelling that week"></textarea></label>'
      : '<label style="font-size:13px;font-weight:600">Reason (optional, sent to ' + esc(r.name.split(' ')[0]) + ')<textarea name="note" rows="2"></textarea></label>') : '') +
    '<button style="background:' + colour + '">' + label + '</button></form>';
}
function btnLink(url, label, colour) { return '<a href="' + url + '" style="background:' + colour + ';color:#fff;padding:8px 16px;border-radius:6px;text-decoration:none">' + label + '</a>'; }
function backLink() { return '<p style="margin-top:1.6rem"><a href="' + dashUrl() + '" target="_top">← All requests</a></p>'; }
function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function out(s) { return ContentService.createTextOutput(s); }
function page(title, body) {
  return HtmlService.createHtmlOutput('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>' +
    'body{font:15px/1.55 system-ui,sans-serif;max-width:36rem;margin:6vh auto;padding:0 1rem;color:#1b2021}h1{font-size:1.4rem}h2{font-size:1.05rem;margin-top:2rem}' +
    '.card{border:1px solid #ddd;border-radius:10px;padding:.2rem 1rem .9rem;margin:.8rem 0}.acts{display:flex;flex-wrap:wrap;gap:.6rem;align-items:flex-end}' +
    'form{display:grid;gap:.4rem;margin:.4rem 0}label{display:grid;gap:.25rem}textarea{font:inherit;padding:.4rem;border:1px solid #ccc;border-radius:6px;min-width:15rem}' +
    'button{border:0;color:#fff;padding:.55rem 1rem;border-radius:6px;font:600 14px system-ui;cursor:pointer;justify-self:start}.muted{color:#777}a{color:#1f5e57}' +
    '</style><h1>' + esc(title) + '</h1>' + body).setTitle('Meeting requests').setXFrameOptionsMode(HtmlService.XFrameOptionsMode.DEFAULT);
}

/* ?busy=1 → my busy times from last week to a year ahead, live, from every calendar in my Google
   account (including an Outlook calendar added there). Start/end only; cached for 5 minutes.
   Google answers free/busy for about two months per question, so the year is asked in pieces. */
function busyNow() {
  var cache = CacheService.getScriptCache(), hit = cache.get('busy');
  if (hit) return hit;
  var ids = CalendarApp.getAllCalendars().map(function (c) { return c.getId(); })
    .filter(function (id) { return !/#(holiday|contacts|weeknum)@/.test(id); });
  var now = new Date(), from = new Date(+now - 7 * 864e5), until = new Date(+now + 366 * 864e5), all = [];
  for (var a = +from; a < +until; a += 56 * 864e5) {
    var b2 = Math.min(+until, a + 56 * 864e5);
    var res = Calendar.Freebusy.query({ timeMin: new Date(a).toISOString(), timeMax: new Date(b2).toISOString(), items: ids.map(function (id) { return { id: id }; }) });
    Object.keys(res.calendars).forEach(function (id) { (res.calendars[id].busy || []).forEach(function (b) { all.push([+new Date(b.start), +new Date(b.end)]); }); });
  }
  all.sort(function (a, b) { return a[0] - b[0]; });
  var merged = [];
  all.forEach(function (b) { var l = merged[merged.length - 1]; if (l && b[0] <= l[1]) l[1] = Math.max(l[1], b[1]); else merged.push(b); });
  var json = JSON.stringify({ updated: now.toISOString(), from: from.toISOString(), to: until.toISOString(), busy: merged.map(function (b) { return [new Date(b[0]).toISOString().slice(0, 16) + 'Z', new Date(b[1]).toISOString().slice(0, 16) + 'Z']; }) });
  cache.put('busy', json, 300);
  return json;
}
