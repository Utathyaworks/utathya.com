/**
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
  scholarId: "MV5go8EAAAAJ",
  asOf: "Nov 2026",
  source: "Google Scholar",
  sourceUrl: null,
  total: 50,
  perYear: { 2024: 1, 2025: 12, 2026: 37 },
  hIndex: 3,
  i10Index: 2
};
