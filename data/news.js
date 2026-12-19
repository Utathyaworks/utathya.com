/**
 * news.js — the scrolling "Updates" feed. Newest first.
 *
 *   when   short date label, e.g. "Nov 2026". NOTE: apart from the MBZUAI and DeepDuo items, the months below
 *          are approximate fill-ins, not checked dates. Correct them when you can.
 *   tag    "career" | "paper" | "service" | "award"
 *   text   one sentence, in your own words
 *   pub    optional: id of a paper in publications.js (the item jumps to it)
 *   link   optional: any URL or #section to open instead
 */
const news = [
  { when: "Dec 2026", tag: "paper",   text: "“Steerable but Not Readable: Fixation Heads in Medical Vision-Language Models” accepted at ICLR 2027.", hot: true },
  { when: "Dec 2026", tag: "career",  text: "Joined MBZUAI in Abu Dhabi as a Research Engineer.", link: "https://mbzuai.ac.ae/" },
  { when: "Nov 2026", tag: "career",  text: "Left CNH Industrial after four years as an ML Software Developer." },
  { when: "Jul 2026", tag: "career",  text: "Co-founded the DeepDuo Foundation (DDF Pvt. Ltd.) and became its Director.", link: "https://deepduofoundation.com/" },
  { when: "Aug 2026", tag: "paper",   text: "TEMPO accepted as an oral at the EMNLP 2026 main conference.", pub: "emnlp2026-tempo" },
  { when: "Sep 2026", tag: "paper",   text: "CIML, on imbalance and missing modalities in skin lesion classification, is in at ICONIP 2026.", pub: "iconip2026-ciml" },
  { when: "Jun 2026", tag: "paper",   text: "Two papers at ICPR 2026: QSFL and LiFGANet.", pub: "icpr2026-qsfl" },
  { when: "May 2026", tag: "service", text: "Co-organising the VISTAC 2 challenge at ICPR 2026 and ECHO at ICME 2026.", link: "#service" },
  { when: "Apr 2026", tag: "paper",   text: "DAMM, on multimodal meme detection, published in Knowledge-Based Systems.", pub: "kbs2026-damm" },
  { when: "Mar 2026", tag: "paper",   text: "FAM-Match accepted at a CVPR 2026 workshop.", pub: "cvprw2026-fammatch" },
  { when: "Feb 2026", tag: "paper",   text: "HCAF-Net, for retinal disease classification, accepted at IEEE CBMS 2026.", pub: "cbms2026-hcafnet" },
  { when: "Oct 2025", tag: "paper",   text: "“Who Remembers What?” accepted at IJCNLP-AACL 2025.", pub: "aacl2025-whr" },
  { when: "Jun 2025", tag: "paper",   text: "HiLEx accepted at ICDAR 2025.", pub: "icdar2025-hilex" },
  { when: "Dec 2025", tag: "service", text: "Co-organised ComSys Hackathons 5 and 6, on face identification and deepfake audio.", link: "#service" },
  { when: "Jul 2025", tag: "paper",   text: "EEG-based schizophrenia detection published in Scientific Reports.", pub: "scirep2025-eeg" },
  { when: "Oct 2024", tag: "award",   text: "Employee of the Quarter (Q3) at CNH Industrial.", link: "#service" }
];
