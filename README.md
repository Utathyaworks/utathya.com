# utathya.com (v2)

Static portfolio site. No build step: open `index.html`, or push the folder to GitHub Pages.

## Where to edit

| To change | Edit |
|---|---|
| Papers, research themes, the note sticker on a paper | `data/publications.js` |
| The scrolling Updates feed | `data/news.js` |
| Citation counters, h-index and the growth chart | `data/citations.js` |
| Bio, journey, people, service, awards, contact | `index.html` |
| Colours and layout | `css/site.css` (tokens are at the top) |

Everything that mentions papers (hero numbers, the chalkboard, theme cards, the list) is
generated from `data/publications.js`, so a new paper only has to be added there.

## Before publishing

- `data/citations.js` is refreshed from Google Scholar every week by `.github/workflows/citations.yml`.
- A paper shows a picture only when its entry names one (`image: "images/papers/..."`); people likewise in `data/people.js`.
- The months on most items in `data/news.js` are approximate and should be corrected.

## Scripts

- `js/site.js` — hero numbers, Updates feed, theme cards, publication list and filters.
- `js/board.js` — the interactive chalkboard (by theme / by year / by people).
- `js/impact.js` — citation counters and the cumulative chart.
