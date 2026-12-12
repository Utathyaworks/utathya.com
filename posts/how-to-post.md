# How to add a post

This draft only appears when the site runs on your own computer, so you can delete or keep it.

## A written post

1. Create a file in `posts/`, for example `posts/my-first-post.md`, and write it in Markdown.
2. Add an entry at the top of `data/blog.js`:

```
{ slug: "my-first-post", kind: "post", date: "2027-01-10", file: "posts/my-first-post.md",
  title: "My first post", summary: "One or two sentences for the card.", tags: ["phd"] },
```

3. Open `blog.html` to check it, then publish.

## A paper card

Add `{ slug: "...", kind: "paper", paper: "<id from publications.js>", date: "..." }`. Title, venue, picture and links come from the publication. Add a `file` too if you write a longer explainer.

## What Markdown works

- `# Heading`, `## Subheading`
- **bold**, *italic*, `code`, [links](https://example.com)
- lists, > quotes, images `![alt](images/x.jpg)` and code blocks
