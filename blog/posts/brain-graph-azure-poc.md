---
title: "Building a graph brain over Azure databases with GitHub Copilot"
date: 2026-06-16
category: Case study
description: "A hands-on proof of concept that unifies Azure SQL, Blob Storage, and APIs into one navigable knowledge bundle — built end to end inside GitHub Copilot."
tags: [azure, graph-rag, okf, copilot, poc]
---

This is a walk-through of a small but complete proof of concept: taking three
decentralized Azure databases plus a blob store and collapsing them into a
single, navigable **knowledge bundle** that an agent can reason over — built
entirely inside GitHub Copilot, with no standing infrastructure.

<div class="post-embed" data-embed="unify-flow"></div>

## The problem

Enterprise data is decentralized by nature. Some of it lives in structured
stores like SQL databases, some sits in unstructured document stores and file
systems, and the rest is only reachable through tools and APIs.

Building an agent that can navigate all of these sources, unify the information,
and answer a real question is hard — and the bottleneck is rarely raw recall.
It is **navigation**. Agents don't inherently know *when* to visit *which*
database for *what* purpose, or how one source relates to another. Without that
map, context retrieval stalls.

## Replicating the problem at a small scale

Rather than boil the ocean, I picked a small, representative slice of the
problem and reproduced it on Azure:

- **Three structured databases** on Azure SQL Server — `sales_db`, `hr_db`, and
  `finance_db` — each with five or six tables.
- **One Azure Blob Storage container** with two folders to stand in for
  unstructured data: `support_tickets` and `internal_communications`.
- A few optional **Markdown data-catalog files** to enrich the landscape with
  extra context.

All of the data was synthetically generated with Copilot, and I deliberately
seeded **semantic and lexical connections across the databases** — so the
interesting relationships were cross-source, not just within a single table.

## How I approached the solution

I leaned on the **Brain Graph Framework** (inspired by
[OKF v0.1](https://cloud.google.com/blog/products/data-analytics/how-the-open-knowledge-format-can-improve-data-sharing/))
and built the pieces an agent needs to produce and consume a knowledge bundle.

**1. A spec and an operating manual.** I wrote a
[`SPEC.md`](https://github.com/abpatramsft/brain-graph-azure-poc/blob/main/SPEC.md)
capturing the high-level OKF design, and updated the
[`copilot-instructions.md`](https://github.com/abpatramsft/brain-graph-azure-poc/blob/main/copilot-instructions.md)
to encode the overall workflow.

**2. A set of reusable skills.** Each step of the pipeline became a focused,
re-runnable Copilot skill:

| Skill | What it does |
| --- | --- |
| [`okf-producer`](https://github.com/abpatramsft/brain-graph-azure-poc/tree/main/.github/skills/okf-producer) | Analyzes each data source and produces the first knowledge bundle |
| [`okf-enrich`](https://github.com/abpatramsft/brain-graph-azure-poc/tree/main/.github/skills/okf-enrich) | Enriches the bundle with extra knowledge from the catalog |
| [`okf-validate`](https://github.com/abpatramsft/brain-graph-azure-poc/tree/main/.github/skills/okf-validate) | Runs automatically after every step to keep the bundle OKF-compliant |
| [`okf-visualize`](https://github.com/abpatramsft/brain-graph-azure-poc/tree/main/.github/skills/okf-visualize) | Renders a self-contained HTML view of the bundle via a Python script |
| [`okf-ask`](https://github.com/abpatramsft/brain-graph-azure-poc/tree/main/.github/skills/okf-ask) | The consumer — runs Graph-RAG over the bundle to answer user queries |

**3. The tools to back them.** I added a small set of
[tools](https://github.com/abpatramsft/brain-graph-azure-poc/tree/main/tools)
so the agent had the right access:

- A **visualizer tool** to generate the HTML map of the bundle.
- **Consumer tools** to fetch and search context across the bundle.
- **Access tools** for Azure Blob Storage and Azure SQL.

With everything wired up, the loop was simple:

```text
produce  →  enrich  →  validate   ⟶   knowledge bundle
```

That produced the bundle. From there, the `/okf-ask` consumer skill answered
questions by combining **graph traversal with in-memory BM25 retrieval** over
the bundle — serving as the interaction layer between the user and the
knowledge.

## Result

The output is a single bundle that captures the whole data landscape and lets
you **search and navigate across it**. The visualizer renders it as an
interactive, self-contained HTML graph:

![Graph visualization of the unified Azure data landscape, with finance_db selected and its tables, citations and related nodes shown in the side panel](media/graph-view.png)

Selecting any node opens a document view with its schema, joins, and the
cross-source relationships the enrichment step discovered:

![Document view for the Departments table, showing its schema, logical foreign keys and related internal-communications documents](media/doc-viewer.png)

**▶ [Watch the end-to-end demo](https://onedrive.cloud.microsoft/:v:/a@7d3xl6cm/S/IQB7f5WVveyVRajseQ_DeAI_AZ6Tkh6W--z9HGm0rnOTxOU?e=1J92Vq)** — a short walk-through of the full flow, from raw Azure sources to querying the bundle.

## Limitations

This was a deliberately small-scale build, so several design choices would need
revisiting before they generalize. The encouraging part is that none of them are
structural dead-ends:

1. **Scale.** The experiment was small, so some design choices may need to be
   reconsidered. But the bundle is *nothing but Markdown* — it can be hosted on
   any file system, anywhere, which is exactly what you want when scaling out.
2. **Retrieval.** I used an in-memory BM25 index. At scale this can be swapped
   for something more robust and distributed without changing the bundle format.
3. **Interface.** The PoC uses GitHub Copilot as the medium — great for ease of
   use and zero local setup, but a production design would likely rethink this.
   The upside: what you get is a portable knowledge bundle that can be shared
   with any developer or DBA to use locally on their own system.

The full proof of concept lives at
[github.com/abpatramsft/brain-graph-azure-poc](https://github.com/abpatramsft/brain-graph-azure-poc).
