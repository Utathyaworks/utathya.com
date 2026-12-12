/* blog.js — the list of blog entries, newest first.
 *
 * Two kinds of entry:
 *   kind: "post"   a written post. Write it in Markdown in posts/<slug>.md; it opens at post.html?p=<slug>.
 *   kind: "paper"  a big card for one of my papers. Set paper: "<id from publications.js>" and the title,
 *                  venue, picture and links come from there. Add file: "posts/<slug>.md" too if I write
 *                  a longer explainer about the paper; the card then links to it as well.
 *
 * Fields: slug, kind, date ("2026-12-11"), title, summary (one or two sentences), tags ([...]),
 *         cover (optional image path), draft (true = only shows on my own computer, at localhost).
 */
const blog = [
  { slug: "tempo", kind: "paper", paper: "emnlp2026-tempo", date: "2026-12-01", tags: ["audio-language", "grounding"],
    summary: "Large audio-language models often know what was said but not when. TEMPO post-trains them on several timing-aware tasks at once so their answers stay grounded in the audio." },
  { slug: "how-to-post", kind: "post", draft: true, date: "2026-12-11", file: "posts/how-to-post.md", tags: ["notes"],
    title: "How to add a post to this blog",
    summary: "A draft that only shows on localhost: the steps for writing a new post or paper card." }
];
