---
title: "A field guide to the Open Knowledge Format v0.1"
date: 2026-06-15
category: Spec
description: "The frontmatter fields, file conventions, and edge types that make OKF interoperable."
tags: [okf, spec, frontmatter]
---

The Open Knowledge Format (OKF) is deliberately boring — and that is the point.
A bundle is **just files**: Markdown bodies for prose, YAML frontmatter for the
handful of fields that need to be queryable. Here is the shape of it.

## The frontmatter fields

Every node carries a small, predictable header:

| Field | Required | Example |
| --- | --- | --- |
| `type` | yes | `table`, `doc`, `api` |
| `title` | yes | `orders` |
| `resource` | yes | `azure-sql://sales/orders` |
| `description` | no | `One purchase per row.` |
| `tags` | no | `[pii, transactional]` |
| `timestamp` | auto | `2026-06-15` |

If a field is not queryable, it does not belong in frontmatter — it belongs in
the body.

## File conventions

- One node, one file. The filename is the node's stable slug.
- Folders group by `type` or by source system — your call, kept consistent.
- The body is plain Markdown: headings, lists, tables, code, links.

## Edge types

Edges are declared inline so they travel with the node that owns them:

```markdown
Joins to [[customers]] on `customer_id`.
Documented by [[orders-runbook]].
Derived from [[raw.events]].
```

A producer step resolves those `[[wiki-links]]` into a graph. Three edge
families cover most of a real system:

1. **Structural** — joins, foreign keys, containment.
2. **Semantic** — "is about", "supersedes", "derived from".
3. **Operational** — "owned by", "documented by", "alerts to".

That is the whole format. Small enough to hold in your head, strict enough for
an agent to traverse without guessing.
