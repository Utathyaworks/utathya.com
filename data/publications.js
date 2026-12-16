/**
 * publications.js — single source of truth for the whole site.
 *
 * Everything on the page that mentions papers is generated from this file:
 * the headline numbers, the "Latest" strip, the research-theme counts,
 * the publication explorer, the per-year chart and the collaboration map.
 * Add a paper here and all of them update.
 *
 * Fields:
 *   id        unique kebab-case string
 *   title     full paper title
 *   short     optional short name for the map (defaults to the text before ":")
 *   authors   comma-separated, "Surname I." style; add * for equal contribution
 *   venue     conference / journal name
 *   year      number
 *   type      "conference" | "workshop" | "journal" | "challenge" | "preprint"
 *   status    "published" | "under_review"
 *   abstract  one or two sentences shown when a paper is expanded
 *   idea      the paper's idea in brief, shown in its dropdown (falls back to abstract)
 *   image     picture shown beside the paper, e.g. "images/papers/emnlp2026-tempo.jpg".
 *             Leave it out and the paper simply shows without a picture.
 *   images    optional list of several pictures, e.g. ["images/papers/a.jpg", "images/papers/b.jpg"];
 *             they fade from one to the next
 *   highlight one-line takeaway (used in the "Latest" strip)
 *   topics    ids from researchThemes below
 *   note      optional; a short personal remark shown as a handwritten
 *             margin note beside the paper (write these in your own words)
 *   paper / arxiv / code / project   real URL, or null (null hides the button)
 *   selected  true to show the paper in the Selected work block at the top
 *   featured  true to allow it in the "Latest" strip (first three are shown)
 */

const researchThemes = [
  { id: "clinical",   label: "Clinical & Medical AI", short: "Clinical AI",
    blurb: "Segmentation and classification for polyps, retina, skin lesions, brain tumours and EEG." },
  { id: "multimodal", label: "Multimodal Learning", short: "Multimodal",
    blurb: "Fusing vision, text and audio, including when modalities are missing or imbalanced." },
  { id: "language",   label: "Language & LLM Reasoning", short: "Language & LLMs",
    blurb: "Information fidelity, temporal grounding and hallucination in language models." },
  { id: "lowsup",     label: "Low-Supervision Learning", short: "Low supervision",
    blurb: "Semi-supervised teacher–student and manifold-matching methods for scarce labels." },
  { id: "efficient",  label: "Efficient & Federated Learning", short: "Efficient & federated",
    blurb: "Lightweight networks, deep feature selection and federated aggregation." },
  { id: "document",   label: "Document Intelligence", short: "Documents",
    blurb: "Layout extraction and datasets for scanned academic documents." },
  { id: "bench",      label: "Benchmarks & Challenges", short: "Challenges",
    blurb: "Shared tasks I co-organised: visual tracking in adverse conditions, hate speech in audio, deepfake voices." },
  { id: "forecast",   label: "Forecasting & Optimisation", short: "Forecasting",
    blurb: "Stock-price prediction, optimisation heuristics and learning from imbalanced data." }
];

// Number shown as "first / co-first author". Set to null to count it automatically
// from the list below (first author, or an author marked with *).
const firstAuthorCount = 14;

const publications = [

  // ── 2026 ──────────────────────────────────────────────────────────
  {
    id: "emnlp2026-tempo",
    selected: true,
    title: "TEMPO: Temporally-grounded Multi-task Post-training for Large Audio-Language Models",
    authors: "Kulkarni A., Jayakumar K., Ghosh S., Aich U., Duraiswami R., Manocha D.",
    venue: "EMNLP 2026 (Main, Oral)",
    year: 2026,
    type: "conference",
    status: "published",
    abstract: "Multi-task post-training approach for large audio-language models that grounds outputs in temporal structure.",
    highlight: "Accepted as an oral presentation at the EMNLP 2026 main conference.",
    topics: ["multimodal", "language"],
    note: "oral, at the main conference!",
    paper: null, arxiv: "https://arxiv.org/abs/2608.29999", code: null, project: "https://kaousheik-26.github.io/tempo",
    featured: true
  },
  {
    id: "iconip2026-ciml",
    title: "CIML: Coupled Imbalance and Missingness Learning for Multimodal Skin Lesion Classification",
    authors: "Aich U., Bhattacharya A., Mandal S., Sinitca A., Kaplun D., Sarkar R.",
    venue: "ICONIP",
    year: 2026,
    type: "conference",
    status: "published",
    abstract: "Joint framework addressing class imbalance and missing modalities in multimodal skin lesion classification.",
    highlight: "Jointly tackles class imbalance and modality missingness for skin lesion classification.",
    topics: ["clinical", "multimodal"],
    paper: "https://doi.org/10.1007/978-981-92-8131-2_29", arxiv: null, code: null, project: null,
    featured: true
  },
  {
    id: "cvprw2026-fammatch",
    title: "FAM-Match: Fractal-Aligned Manifold Matching with Adaptive Routing Framework for Semi-Supervised Medical Image Classification",
    authors: "Gayen S., Aich U., Minenkov D., Kaplun D., Sarkar R.",
    venue: "CVPRW",
    year: 2026,
    type: "workshop",
    status: "published",
    abstract: "Semi-supervised medical image classification via fractal-aligned manifold matching with adaptive sample routing.",
    highlight: "Adaptive routing framework for semi-supervised medical image classification.",
    topics: ["clinical", "lowsup"],
    paper: null, arxiv: null, code: null, project: null,
    featured: true
  },
  {
    id: "cbms2026-hcafnet",
    title: "HCAF-Net: Hierarchical Cross-Attention Fusion for Retinal Disease Classification",
    authors: "Aich U.*, Bhanja H.*, Ramos-Soto O., Oliva D., Rosas-Ordaz L.F., Zapotecas-Martínez S., Sarkar R.",
    venue: "IEEE CBMS",
    year: 2026,
    type: "conference",
    status: "published",
    abstract: "Hierarchical cross-attention fusion architecture for retinal disease classification from fundus imaging.",
    highlight: "Hierarchical cross-attention fusion for retinal disease classification.",
    topics: ["clinical"],
    paper: "https://doi.org/10.1109/cbms69103.2026.00180", arxiv: null, code: null, project: null,
    featured: true
  },
  {
    id: "icpr2026-qsfl",
    title: "QSFL: A Quasi-Sequential Federated Learning Framework with Performance-aware Aggregation",
    authors: "Aich U.*, Neogi S.*, Sengupta A.*, Bhanja H.*, Gulvanskii V., Kaplun D., Sarkar R.",
    venue: "ICPR",
    year: 2026,
    type: "conference",
    status: "published",
    abstract: "Federated learning framework using quasi-sequential client updates with performance-aware aggregation.",
    highlight: "Performance-aware aggregation for quasi-sequential federated learning.",
    topics: ["efficient"],
    paper: "https://doi.org/10.1007/978-3-032-31927-2_9", arxiv: null, code: null, project: null,
    featured: false
  },
  {
    id: "icpr2026-lifganet",
    title: "LiFGANet: Lightweight Frequency and Gradient Aware Network for Robust Image Classification",
    authors: "Banerjee J.*, Aich U.*, Bhattacharya U.",
    venue: "ICPR",
    year: 2026,
    type: "conference",
    status: "published",
    abstract: "Lightweight network combining frequency- and gradient-aware features for robust image classification.",
    highlight: "Lightweight frequency- and gradient-aware design for robust classification.",
    topics: ["efficient"],
    paper: "https://doi.org/10.1007/978-3-032-31933-3_45", arxiv: null, code: null, project: null,
    featured: false
  },
  {
    id: "kbs2026-damm",
    title: "DAMM: Dynamic Modality Aware Weighted Embeddings Fusion for Multimodal Meme Detection",
    authors: "Imam M.*, Aich U.*, Sarkar R.",
    venue: "Knowledge-Based Systems",
    year: 2026,
    type: "journal",
    status: "published",
    abstract: "Dynamic modality-aware weighting of embeddings for fusing text and image signals in meme detection.",
    highlight: "Dynamic, modality-aware embedding fusion for multimodal meme detection.",
    topics: ["multimodal"],
    paper: "https://doi.org/10.1016/j.knosys.2026.116126", arxiv: null, code: null, project: null,
    selected: true,
    featured: false
  },
  {
    id: "icpr2026-vistac2",
    short: "VISTAC-2",
    title: "ICPR 2026 Competition on VISual Tracking in Adverse Conditions (VISTAC-2)",
    authors: "Ali A., Acharjee S., Aich U., Mandal S., Chaudhuri S.S., Agaian S.S., Djemal K., Chen Y.-H., Metta C., Mandal D., Sur C.",
    venue: "ICPR",
    year: 2026,
    type: "challenge",
    status: "published",
    abstract: null,
    highlight: null,
    topics: ["bench"],
    paper: "https://doi.org/10.1007/978-3-032-31936-4_15", arxiv: null, code: null, project: null,
    featured: false
  },
  {
    id: "icmew2026-echo",
    short: "ECHO",
    title: "ICME 2026 Challenge on Multilingual Multimodal Hate Speech Detection in Speech (ECHO: Ethical Communication for Human Outreach)",
    authors: "Ali A., Acharjee S., Aich U., Mandal S., Banerjee J., Chaudhuri S.S., Agaian S.S., Djemal K., Pal R., Sarkar S., Manna S., Sanki A., Sanyal S., Mallick K.",
    venue: "IEEE ICME Workshops",
    year: 2026,
    type: "challenge",
    status: "published",
    abstract: null,
    highlight: null,
    topics: ["bench","multimodal"],
    paper: "https://doi.org/10.1109/icmew69720.2026.11720807", arxiv: null, code: null, project: null,
    featured: false
  },

  // ── 2025 ──────────────────────────────────────────────────────────
  {
    id: "aacl2025-whr",
    selected: true,
    short: "Who Remembers What?",
    title: "Who Remembers What? Tracing Information Fidelity in Human–AI Chains",
    authors: "Acharjee S.*, Aich U.*, Mandal D., Ali A.*",
    venue: "IJCNLP-AACL",
    year: 2025,
    type: "conference",
    status: "published",
    abstract: "Study of information fidelity as content is relayed through chains of human and AI participants.",
    highlight: "Traces information fidelity across human–AI relay chains.",
    topics: ["language"],
    paper: "https://aclanthology.org/2025.ijcnlp-long.146/", arxiv: null, code: "https://github.com/transtrace6/TransTrace", project: null,
    featured: true
  },
  {
    id: "icdar2025-hilex",
    selected: true,
    title: "HiLEx: Image-based Hierarchical Layout Extraction from Question Papers",
    authors: "Aich U., Chakraborty S., Sadhukhan D., Ghosh S., Saha T.",
    venue: "ICDAR",
    year: 2025,
    type: "conference",
    status: "published",
    abstract: "Image-based extraction of hierarchical layout structure from scanned question papers.",
    highlight: "Hierarchical layout extraction for question-paper images.",
    topics: ["document"],
    paper: "https://doi.org/10.1007/978-3-032-04627-7_28", arxiv: null, code: "https://github.com/HiLEx-DLA/HiLEx", project: "https://hilex-dla.github.io/HiLEx",
    featured: true
  },
  {
    id: "miua2025-drasu",
    title: "DRASU-Net: Dual-Backbone and Residual Atrous Squeeze Module-Aided U-Net Model for Polyp Segmentation",
    authors: "Aich U.*, Roy R.*, Eroshkin A., Kaplun D., Sarkar R.",
    venue: "MIUA",
    year: 2025,
    type: "conference",
    status: "published",
    abstract: "Dual-backbone U-Net with residual atrous squeeze modules for polyp segmentation.",
    highlight: "Dual-backbone, residual atrous squeeze U-Net for polyp segmentation.",
    topics: ["clinical"],
    paper: "https://doi.org/10.1007/978-3-031-98694-9_13", arxiv: null, code: null, project: null,
    featured: true
  },
  {
    id: "sipaim2025-fsts",
    title: "FSTS-Net: A Feature-mixing aided Semi-supervised Teacher-Student Network for Polyp Image Segmentation",
    authors: "Roy R.*, Aich U.*, Lyanova A., Kaplun D., Sarkar R.",
    venue: "SIPAIM",
    year: 2025,
    type: "conference",
    status: "published",
    abstract: "Semi-supervised teacher–student network with feature mixing for polyp segmentation.",
    highlight: "Feature-mixing teacher–student training for semi-supervised polyp segmentation.",
    topics: ["clinical", "lowsup"],
    paper: "https://doi.org/10.1109/sipaim67325.2025.11283149", arxiv: null, code: null, project: null,
    featured: false
  },
  {
    id: "scirep2025-eeg",
    short: "EEG schizophrenia",
    title: "Schizophrenia Detection from Electroencephalogram Signals using Image Encoding and Wrapper-Based Deep Feature Selection Approach",
    authors: "Aich U.*, Saha A.*, Woźniak M., Ijaz M.F., Singh P.K.",
    venue: "Scientific Reports",
    year: 2025,
    type: "journal",
    status: "published",
    abstract: "EEG-based schizophrenia detection using image-encoded signals and wrapper-based deep feature selection.",
    highlight: "Image-encoding and wrapper-based feature selection for EEG-based schizophrenia detection.",
    topics: ["clinical", "efficient"],
    paper: "https://doi.org/10.1038/s41598-025-06121-7", arxiv: null, code: null, project: null,
    featured: false
  },
  {
    id: "icdec2025-comsys6",
    short: "VoiceHack",
    title: "COMSYS Hackathon-6: VoiceHack Hack the Fake, Save the Real",
    authors: "Aich U., Gayen S., Banerjee J., Mallick K., Mollah A.F., Sarkar R.",
    venue: "International Conference on Data, Electronics and Computing",
    year: 2025,
    type: "challenge",
    status: "published",
    abstract: null,
    highlight: null,
    topics: ["bench"],
    paper: "https://doi.org/10.1007/978-3-032-27448-9_25", arxiv: null, code: null, project: null,
    featured: false
  },
  {
    id: "arxiv2025-dlmul",
    short: "Does LM Understand Language?",
    title: "Does Language Model Understand Language?",
    authors: "Acharjee S., Aich U., Ali A.",
    venue: "arXiv preprint arXiv:2509.12459",
    year: 2025,
    type: "preprint",
    status: "published",
    abstract: null,
    highlight: null,
    topics: ["language"],
    paper: null, arxiv: "https://arxiv.org/abs/2509.12459", code: null, project: null,
    featured: false
  },
  {
    hidden: true,   // kept for my records and the CV, not shown on the site
    id: "2025-stocktrendnet",
    short: "StockTrendNet",
    title: "StockTrendNet – Residual Learning-Based Deep Model for Accurate Stock Price Prediction",
    authors: "Mandal S., Chatterjee A., Bhattacharya A., Chakraborty A., Aich U., Sarkar R.",
    venue: "International Conference on Computing, Intelligence, and Application (CIACON)",
    year: 2025,
    type: "conference",
    status: "published",
    abstract: null,
    highlight: null,
    topics: ["forecast"],
    paper: "https://doi.org/10.1109/ciacon65473.2025.11189407", arxiv: null, code: null, project: null,
    featured: false
  },
  {
    hidden: true,   // kept for my records and the CV, not shown on the site
    id: "2025-finstocknet",
    short: "FinStock-Net",
    title: "FinStock-Net – Financial Integration of Short & Medium Trends for Stock Price Prediction",
    authors: "Bhattacharya A., Chakraborty A., Mandal S., Chatterjee A., Aich U., Sarkar R.",
    venue: "International Conference on Computational Intelligence in Communications and Business Analytics",
    year: 2025,
    type: "conference",
    status: "published",
    abstract: null,
    highlight: null,
    topics: ["forecast"],
    paper: "https://doi.org/10.1007/978-3-032-17184-9_24", arxiv: null, code: null, project: null,
    featured: false
  },
  {
    hidden: true,   // kept for my records and the CV, not shown on the site
    id: "2025-vehicle-pruning",
    short: "Vehicle pruning",
    title: "Efficient vehicle classification using a streamlined pruned deep learning model",
    authors: "Mondal A., Aich U., Singh P.K.",
    venue: "6th International Conference on Recent Advances in Information Technology (RAIT)",
    year: 2025,
    type: "conference",
    status: "published",
    abstract: null,
    highlight: null,
    topics: ["efficient"],
    paper: "https://doi.org/10.1109/rait65068.2025.11088911", arxiv: null, code: null, project: null,
    featured: false
  },

  // ── 2024 ──────────────────────────────────────────────────────────
  {
    id: "sncs2024-braintumor",
    short: "Brain tumour",
    title: "Efficient Brain Tumor Classification Using Filter-Based Deep Feature Selection Methodology",
    authors: "Kar S.*, Aich U.*, Singh P.K.",
    venue: "SN Computer Science",
    year: 2024,
    type: "journal",
    status: "published",
    abstract: "Filter-based deep feature selection methodology for efficient brain tumor classification.",
    highlight: "Filter-based deep feature selection for efficient brain tumor classification.",
    topics: ["clinical", "efficient"],
    paper: "https://doi.org/10.1007/s42979-024-03392-1", arxiv: null, code: null, project: null,
    featured: false
  },
  {
    hidden: true,   // kept for my records and the CV, not shown on the site
    id: "2024-asbo",
    short: "Less Can Be Good",
    title: "Less Can Be Good: Modified ASBO Optimization to Reduce Fitness Function Calls",
    authors: "Paul A., Aich U., Ghosh S.",
    venue: "International Conference on Artificial Intelligence and Sustainable Computing",
    year: 2024,
    type: "conference",
    status: "published",
    abstract: null,
    highlight: null,
    topics: ["forecast"],
    paper: "https://doi.org/10.1007/978-981-92-2638-2_26", arxiv: null, code: null, project: null,
    featured: false
  },
  {
    id: "ceur2024-mads",
    short: "MADS",
    title: "MADS: A Multi-modal Academic Document Segmentation Dataset for Smart Question Bank Management",
    authors: "Aich U., Ghosh S., Saha T.",
    venue: "Symposium on NLP for Social Good (NSG), CEUR Workshop Proceedings vol. 3764",
    year: 2024,
    type: "workshop",
    status: "published",
    abstract: null,
    highlight: null,
    topics: ["document"],
    paper: "https://ceur-ws.org/Vol-3764/paper1.pdf", arxiv: null, code: null, project: null,
    featured: false
  },

  // ── 2023 ──────────────────────────────────────────────────────────
  {
    hidden: true,   // kept for my records and the CV, not shown on the site
    id: "2023-imbalanced",
    short: "Imbalanced learning study",
    title: "A Comprehensive Study of the Performances of Imbalanced Data Learning Methods with Different Optimization Techniques",
    authors: "Roy D., Aich U., Roy A., Roy U.",
    venue: "International Conference on Advanced Computing, Machine Learning, Robotics and Internet Technologies",
    year: 2023,
    type: "conference",
    status: "published",
    abstract: null,
    highlight: null,
    topics: ["forecast"],
    paper: "https://doi.org/10.1007/978-3-031-47221-3_19", arxiv: null, code: null, project: null,
    featured: false
  }

];

/* papers marked hidden stay in this file (CV, citation counts) but are not shown anywhere on the site */
for (let i = publications.length - 1; i >= 0; i--) if (publications[i].hidden) publications.splice(i, 1);
