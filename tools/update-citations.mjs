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

const res = await fetch(`https://scholar.google.com/citations?user=${encodeURIComponent(id)}&hl=en`, {
  headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36', 'Accept-Language': 'en' }
});
if (!res.ok) { console.error('Scholar answered ' + res.status + '; keeping the existing numbers.'); process.exit(1); }
const html = await res.text();

const years = [...html.matchAll(/class="gsc_g_t"[^>]*>(\d{4})</g)].map(m => +m[1]);
const bars = [...html.matchAll(/class="gsc_g_a"[^>]*z-index:(\d+)[^>]*>\s*<span class="gsc_g_al">(\d+)</g)];
const table = [...html.matchAll(/class="gsc_rsb_std">(\d+)</g)].map(m => +m[1]);
if (!years.length || table.length < 6) { console.error('Could not read the profile (blocked or layout changed); keeping the existing numbers.'); process.exit(1); }

// A year without citations has no bar; each bar's z-index counts back from the last year.
const perYear = Object.fromEntries(years.map(y => [y, 0]));
for (const b of bars) { const y = years[years.length - +b[1]]; if (y) perYear[y] = +b[2]; }
const [total, , hIndex, , i10Index] = table;
const asOf = new Date().toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });

writeFileSync(file, `/**
 * citations.js — numbers for the "Impact" section.
 * Written by tools/update-citations.mjs from the Google Scholar profile below.
 *
 *   scholarId  the part after "user=" in the Google Scholar profile URL
 *   total      all citations (can be a little more than the yearly bars add up to)
 *   perYear    citations RECEIVED in each year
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
  i10Index: ${i10Index}
};
`);
console.log(`Updated: ${total} citations, h-index ${hIndex}, i10-index ${i10Index}, per year ${JSON.stringify(perYear)}`);
