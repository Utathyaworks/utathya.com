// Writes data/availability.js: the busy times (start and end only, nothing else) from my calendars,
// for the next two weeks. Calendars are read from their private iCal links, passed in as secrets:
//   GCAL_ICS     Google Calendar → Settings → my calendar → "Secret address in iCal format"
//   OUTLOOK_ICS  Outlook on the web → Settings → Calendar → Shared calendars → Publish → ICS link
// Events marked "Free" (transparent) or cancelled are ignored; overlapping times are merged.
// The file is only rewritten when the busy times change, so the hourly job commits rarely.
//   node tools/update-availability.mjs            real data (needs node-ical and the secrets)
//   node tools/update-availability.mjs --sample   made-up data for trying the page locally
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const OUT = new URL('../data/availability.js', import.meta.url);
const TZ = 'Asia/Dubai';
// My Google calendar is public as free/busy only, so this link shows "Busy" and nothing else.
const GOOGLE_PUBLIC = 'https://calendar.google.com/calendar/ical/us4decaich%40gmail.com/public/basic.ics';
const WORK = { days: [1, 2, 3, 4, 5, 6, 0], blocks: [[8, 16], [19, 23]] };   // every day, 08:00–16:00 and 19:00–23:00 Abu Dhabi time
// from Monday 00:00 of this week (Abu Dhabi, GMT+4) so this week's earlier meetings still show; to a year ahead
const DAY = 864e5, GST = 4 * 36e5, today = Math.floor((Date.now() + GST) / DAY) * DAY;
const from = today - ((new Date(today).getUTCDay() + 6) % 7) * DAY - GST, to = Date.now() + 366 * DAY;   // a year ahead

// On my own computer the links can live in .calendar-links (KEY=value lines; never committed).
const LINKS = new URL('../.calendar-links', import.meta.url);
if (existsSync(LINKS)) readFileSync(LINKS, 'utf8').split(/\r?\n/).forEach(l => { const m = l.match(/^(\w+)=(.+)$/); if (m && !process.env[m[1]]) process.env[m[1]] = m[2].trim(); });

/* Outlook's blocks are also written on their own: when the page gets live Google times from my
   Apps Script, it uses those for Google and takes only Outlook from this file, so nothing is doubled */
const OUTLOOK_RAW = [];

async function realBusy() {
  const ical = (await import('node-ical')).default;
  const feeds = [process.env.GCAL_ICS || GOOGLE_PUBLIC, process.env.OUTLOOK_ICS].filter(Boolean);
  if (!feeds.length) throw new Error('No calendar links: set GCAL_ICS and/or OUTLOOK_ICS.');
  const out = [];
  for (const url of feeds) {
    const before = out.length, data = await ical.async.fromURL(url);
    for (const ev of Object.values(data)) {
      if (ev.type !== 'VEVENT' || ev.transparency === 'TRANSPARENT' || ev.status === 'CANCELLED') continue;
      const s0 = +ev.start, len = (ev.end ? +ev.end : s0 + DAY) - s0;
      const ok = o => o.status !== 'CANCELLED' && o.transparency !== 'TRANSPARENT';
      if (!ev.rrule) {
        /* Google's free/busy feed lists each repeat as its own copy with the same UID;
           the parser files those copies under `recurrences`, so take them from there too */
        out.push([s0, s0 + len]);
        Object.values(ev.recurrences || {}).forEach(o => { if (ok(o)) out.push([+o.start, +(o.end || o.start)]); });
        continue;
      }
      for (const d of ev.rrule.between(new Date(from - len), new Date(to), true)) {
        const key = d.toISOString().slice(0, 10);
        if (ev.exdate && ev.exdate[key]) continue;
        const o = ev.recurrences && ev.recurrences[key];
        if (o) { if (o.status !== 'CANCELLED' && o.transparency !== 'TRANSPARENT') out.push([+o.start, +(o.end || o.start)]); }
        else out.push([+d, +d + len]);
      }
    }
    /* say what each calendar gave, in Abu Dhabi time */
    const name = /outlook|office365/.test(url) ? 'Outlook' : 'Google';
    const mine = out.slice(before).filter(([s, e]) => e > from && s < to).sort((a, b) => a[0] - b[0]);
    const t = (x, o) => new Date(x).toLocaleString('en-GB', Object.assign({ timeZone: TZ, hour: '2-digit', minute: '2-digit' }, o));
    console.log(name + ': ' + mine.length + ' busy block(s) in the next year (next two weeks listed)');
    mine.filter(([s]) => s < Date.now() + 15 * DAY).forEach(([s, e]) => console.log('   ' + t(s, { weekday: 'short', day: 'numeric', month: 'short' }) + ' to ' + t(e)));
    if (name === 'Outlook') OUTLOOK_RAW.push(...mine);
  }
  return out;
}

function sampleBusy() {           // a believable week: stand-ups, a few meetings, a long block
  const out = [], dubai = 4 * 36e5, today = Math.floor((Date.now() + dubai) / DAY) * DAY - dubai;
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = -1; i < 15; i++) {
    const day = today + i * DAY, wd = new Date(day + dubai).getUTCDay();
    if (wd === 0 || wd === 6) continue;
    const at = (h, m = 0) => day + (h * 60 + m) * 6e4;
    out.push([at(9, 30), at(10)]);
    for (let k = 0; k < 3; k++) { const h = 10 + Math.floor(rnd() * 6), m = rnd() < .5 ? 0 : 30; out.push([at(h, m), at(h, m) + (rnd() < .5 ? 30 : 60) * 6e4]); }
    if (wd === 3) out.push([at(13), at(15)]);
  }
  return out;
}

const raw = process.argv.includes('--sample') ? sampleBusy() : await realBusy();
/* No Outlook link here (e.g. the GitHub job before the secret is set): keep the Outlook times already
   in the file, so a run with Google only doesn't wipe my Outlook meetings off the page. */
if (!process.env.OUTLOOK_ICS && !process.argv.includes('--sample') && existsSync(OUT)) {
  const prev = (readFileSync(OUT, 'utf8').match(/"outlook":\s*(\[[^;]*?\])\}/) || [])[1];
  if (prev) { const kept = JSON.parse(prev).map(([s, e]) => [Date.parse(s), Date.parse(e)]); OUTLOOK_RAW.push(...kept); raw.push(...kept); console.log('Outlook: no link, kept ' + kept.length + ' block(s) from the file'); }
}
function tidy(list) {
  const merged = [];
  list.filter(([s, e]) => e > from && s < to && e > s).sort((a, b) => a[0] - b[0]).forEach(([s, e]) => {
    const last = merged[merged.length - 1];
    if (last && s <= last[1]) last[1] = Math.max(last[1], e); else merged.push([s, e]);
  });
  return merged.map(([s, e]) => [new Date(s).toISOString().slice(0, 16) + 'Z', new Date(e).toISOString().slice(0, 16) + 'Z']);
}
const busy = tidy(raw), outlook = tidy(OUTLOOK_RAW);

const old = existsSync(OUT) ? readFileSync(OUT, 'utf8') : '';
const oldBusy = (old.match(/"busy":\s*(\[[\s\S]*?\]\])/) || [])[1];
if (oldBusy && JSON.stringify(JSON.parse(oldBusy)) === JSON.stringify(busy) && old.includes(JSON.stringify(WORK)) && !process.argv.includes('--sample') && !process.argv.includes('--always')) {
  console.log('Busy times unchanged.'); process.exit(0);
}
const head = { tz: TZ, work: WORK, updated: new Date().toISOString(), sample: process.argv.includes('--sample') || undefined };
const body = JSON.stringify(head).slice(0, -1) + ',\n "busy": [\n' + busy.map(b => '  ' + JSON.stringify(b)).join(',\n') + '],\n "outlook": ' + JSON.stringify(outlook) + '}';
writeFileSync(OUT, '/* Written by tools/update-availability.mjs: busy times only, no event details. */\nwindow.availability = ' + body + ';\n');
console.log(busy.length + ' busy blocks written.');
