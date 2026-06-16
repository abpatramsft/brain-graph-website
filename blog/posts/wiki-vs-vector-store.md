---
title: "Why a wiki beats a vector store for agent navigation"
date: 2026-06-12
category: Concept
description: "How a portable, human-readable knowledge bundle outperforms opaque embeddings for traversal."
tags: [graph-rag, retrieval, agents]
---

Most agent stacks reach for a vector database the moment "memory" comes up.
Embeddings are easy to add and genuinely great at fuzzy recall — but recall is
not the same as **navigation**.

## Recall vs. navigation

A vector store answers *"what looks similar to this query?"* What an agent
actually needs, when reasoning across your databases, is *"what is connected to
this, and how?"* Those are different questions.

- **Recall** returns a bag of nearby chunks.
- **Navigation** returns a path: this table → joins to → that table → described
  by → this document.

Brain Graph Framework optimizes for the second.

## Why a wiki

A knowledge bundle in Brain Graph Framework is just Markdown with YAML frontmatter. That
single choice buys you a lot:

1. It is **human-readable** — you can audit every node and edge by eye.
2. It is **diffable** — every change shows up in a pull request.
3. It is **portable** — ship it as a tarball, mount it on any filesystem.

> The graph is the index. The wiki is the source of truth.

## A node is just a file

A single node looks like this:

```yaml
---
type: table
title: orders
resource: azure-sql://sales/orders
tags: [transactional, pii]
---
The `orders` table records every purchase. Joins to `customers` on `customer_id`.
```

No new runtime. No SDK. Just files your agent — and your team — can read,
review, and trust.

[Read about the Open Knowledge Format →](https://cloud.google.com/blog/products/data-analytics/how-the-open-knowledge-format-can-improve-data-sharing/)
