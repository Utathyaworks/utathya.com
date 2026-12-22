/**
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
  scholarId: "MV5go8EAAAAJ",
  asOf: "Dec 2026",
  source: "Google Scholar",
  sourceUrl: null,
  total: 47,
  perYear: { 2025: 10, 2026: 37 },
  hIndex: 3,
  i10Index: 2,
  history: [{"m":"2026-11","total":50,"h":3},{"m":"2026-12","total":47,"h":3}],
  perPaper: {
    "schizophreniadetectionfromelectroencephalogramsignalsusingimageencodingandwrapperbaseddeepfeatureselectionapproach": 25,
    "efficientbraintumorclassificationusingfilterbaseddeepfeatureselectionmethodology": 15,
    "hileximagebasedhierarchicallayoutextractionfromquestionpapers": 3,
    "tempotemporallygroundedmultitaskposttrainingforlargeaudiolanguagemodels": 2,
    "whorememberswhattracinginformationfidelityinhumanaichains": 2
  }
};
