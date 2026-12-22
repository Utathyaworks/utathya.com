// Reads the public Google Scholar profile and rewrites data/citations.js.
// Run by hand:  node tools/update-citations.mjs
// Also run weekly by .github/workflows/citations.yml.
// If Scholar refuses the request or the page cannot be parsed, nothing is changed.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const file = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data', 'citations.js');
const current = readFileSync(file, 'utf8');
const id = (current.match(/scholarId:\s*"([^"]+)"/) || [])[1];
if (!id) { console.error('No scholarId set in data/citations.js'); process.exit(1); }

const res = await fetch(`https://scholar.google.com/citations?user=${encodeURIComponent(id)}&hl=en&cstart=0&pagesize=100`, {
  headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36', 'Accept-Language': 'en' }
});
if (!res.ok) { console.error('Scholar answered ' + res.status + '; keeping the existing numbers.'); process.exit(1); }
const html = await res.text();

const years = [...html.matchAll(/class="gsc_g_t"[^>]*>(\d{4})</g)].map(m => +m[1]);
const bars = [...html.matchAll(/class="gsc_g_a"[^>]*z-index:(\d+)[^>]*>\s*<span class="gsc_g_al">(\d+)</g)];
const table = [...html.matchAll(/class="gsc_rsb_std">(\d+)</g)].map(m => +m[1]);
if (!years.length || table.length < 6) { console.error('Could not read the profile (blocked or layout changed); keeping the existing numbers.'); process.exit(1); }

// Citations only go up. Scholar sometimes serves an incomplete page (fewer papers, lower totals);
// never let that replace good numbers. Pass --allow-drop to accept a real drop (e.g. a paper removed).
const prevTotal = +((current.match(/total:\s*(\d+)/) || [])[1] || 0);
if (table[0] < prevTotal && !process.argv.includes('--allow-drop')) {
  console.error('Scholar shows ' + table[0] + ' citations, fewer than the ' + prevTotal + ' on the site; looks like an incomplete page, keeping the existing numbers.');
  process.exit(1);
}

// A year without citations has no bar; each bar's z-index counts back from the last year.
const perYear = Object.fromEntries(years.map(y => [y, 0]));
for (const b of bars) { const y = years[years.length - +b[1]]; if (y) perYear[y] = +b[2]; }
const [total, , hIndex, , i10Index] = table;
const asOf = new Date().toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });

// Citations per paper, keyed by the title reduced to lowercase letters and digits
// (the same reduction js/site.js applies to the titles in publications.js).
const text = s => s.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&[a-z]+;/g, ' ');
const perPaper = {};
for (const m of html.matchAll(/<tr class="gsc_a_tr">([\s\S]*?)<\/tr>/g)) {
  const title = text((m[1].match(/class="gsc_a_at"[^>]*>([\s\S]*?)<\/a>/) || [])[1] || '');
  const n = +((m[1].match(/class="gsc_a_ac[^"]*"[^>]*>(\d+)</) || [])[1] || 0);
  const key = title.toLowerCase().replace(/[^a-z0-9]+/g, '');
  if (key && n) perPaper[key] = n;
}

// One entry per month, so the h-index and total can be followed over time.
let history = [];
try { history = JSON.parse((current.match(/history:\s*(\[.*\])/) || [])[1] || '[]'); } catch { history = []; }
const month = new Date().toISOString().slice(0, 7);
history = history.filter(e => e.m !== month).concat({ m: month, total, h: hIndex });

writeFileSync(file, `/**
 * citations.js — numbers for the small citations graph and the "Cited by" labels.
 * Written by tools/update-citations.mjs from the Google Scholar profile below.
 *
 *   scholarId  the part after "user=" in the Google Scholar profile URL
 *   total      all citations (can be a little more than the yearly numbers add up to)
 *   perYear    citations RECEIVED in each year
 *   perPaper   citations per paper, keyed by a simplified title
 *   sample     true shows a red "sample numbers" label on the page
 */
const citations = {
  sample: false,
  scholarId: "${id}",
  asOf: "${asOf}",
  source: "Google Scholar",
  sourceUrl: null,
  total: ${total},
  perYear: { ${Object.entries(perYear).map(([y, n]) => `${y}: ${n}`).join(', ')} },
  hIndex: ${hIndex},
  i10Index: ${i10Index},
  history: ${JSON.stringify(history)},
  perPaper: ${JSON.stringify(perPaper, null, 4).replace(/\n\}$/, '\n  }')}
};
`);
console.log(`Updated: ${total} citations, h-index ${hIndex}, i10-index ${i10Index}, per year ${JSON.stringify(perYear)}, ${Object.keys(perPaper).length} cited papers`);
