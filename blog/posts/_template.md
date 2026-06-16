---
title: "Your post title here"
date: 2026-06-16
category: Note
description: "One-sentence summary shown on the blog cards and used as the meta description."
tags: [tag-one, tag-two]
---

Write your post in **Markdown**. The `---` block above is YAML frontmatter and
powers the card title, date, category, tags, and the post header.

## A heading

- Bullet points work
- So do [links](https://example.com), `inline code`, and code blocks:

```js
console.log("hello, graph");
```

> Blockquotes render with a nice accent rule.

## How to publish this post

1. Save this file as `blog/posts/<your-slug>.md` (e.g. `my-first-post.md`).
2. Add `"<your-slug>"` to the array in `blog/posts.json`.
3. Refresh — it appears on the homepage (latest 3) and the blog index
   automatically, newest first.

> Tip: this file is named `_template.md` and is **not** listed in `posts.json`,
> so it never shows up on the site. Copy it to start a new post.
