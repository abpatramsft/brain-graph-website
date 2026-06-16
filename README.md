# Brain Graph Framework — landing page

A single-page, fully static marketing site for **Brain Graph Framework** — an agent-based
orchestrator and unifier for your knowledge layer, built on the Open Knowledge
Format (OKF v0.1).

No build step, no framework, no dependencies. Just HTML, CSS, and vanilla JS —
ready to drop onto GitHub Pages.

```
okf-website/
├─ index.html          # homepage (all landing-page markup)
├─ assets/
│  ├─ styles.css       # styling (EVO-inspired, light theme) + blog styles
│  ├─ app.js           # interactions + orbital canvas visualization
│  └─ blog.js          # blog engine (loads Markdown posts, renders them)
├─ blog/
│  ├─ index.html       # blog listing page (lists every post)
│  ├─ post.html        # single-post reader (?slug=<slug>)
│  ├─ posts.json       # manifest: the list of published post slugs
│  └─ posts/
│     ├─ _template.md  # copy this to start a new post (not published)
│     └─ *.md          # one Markdown file per post
├─ .nojekyll           # serve files as-is (skip Jekyll processing)
└─ about.md            # source notes for the copy
```

## Preview locally

The landing page is fully static, but the **blog loads posts from local files**
(via `fetch`), which browsers block on the `file://` protocol. So run a static
server to preview — don't just double-click `index.html`:

```bash
# Python 3
python -m http.server 8080
# then visit http://localhost:8080
```

## Writing blog posts

Publishing a post takes two steps — no build, no rebuild, no framework.

**1. Create the Markdown file** under `blog/posts/`, named with the slug you
want in the URL (e.g. `my-first-post.md`). Start every file with a YAML
frontmatter block, then write the body in Markdown:

```markdown
---
title: "Why graphs beat blobs"
date: 2026-06-16
category: Concept
description: "A one-line summary shown on the cards and as the meta description."
tags: [graphs, okf, agents]
---

Write the post body in **Markdown**. Headings, lists, links, `code`,
code blocks, > blockquotes, tables, and images all render.
```

The easiest way to start is to copy [`blog/posts/_template.md`](blog/posts/_template.md).

| Frontmatter field | Required | Purpose |
| --- | --- | --- |
| `title` | yes | Post title (cards + page heading) |
| `date` | yes | `YYYY-MM-DD`; controls ordering (newest first) |
| `category` | no | Small label on the card (e.g. `Concept`) |
| `description` | no | Card excerpt + `<meta name="description">` |
| `tags` | no | `[a, b, c]` — shown as pills on the post |

**2. Register the slug** by adding it to the array in
[`blog/posts.json`](blog/posts.json):

```json
[
  "my-first-post",
  "okf-v0-1-field-guide",
  "wiki-vs-vector-store"
]
```

That's it. The post now appears automatically:

- on the **homepage** (the 3 most recent posts), and
- on the **blog index** at `blog/index.html` (every post, newest first),

and it's readable at `blog/post.html?slug=my-first-post`. Reading time is
computed for you.

> Markdown is rendered in the browser with [marked](https://marked.js.org/) and
> sanitized with [DOMPurify](https://github.com/cure53/DOMPurify), both loaded
> from a CDN **only** on the post page. Everything else is dependency-free.

## Deploy to GitHub Pages

You do **not** need Jekyll — the `.nojekyll` file tells GitHub to serve the files
untouched, which is what we want for a hand-written static site.

1. Create a repo and push this folder's contents to the **root** of the default
   branch (e.g. `main`). `index.html` must sit at the repository root.
2. On GitHub: **Settings → Pages**.
3. Under **Build and deployment**, set **Source = Deploy from a branch**.
4. Choose **Branch = `main`** and **Folder = `/ (root)`**, then **Save**.
5. Wait ~1 minute. Your site goes live at
   `https://<username>.github.io/<repo>/`.

> Tip: For a user/organization site, name the repo `<username>.github.io` and it
> will be served from `https://<username>.github.io/`.

That's it — no Actions workflow or `_config.yml` required.
