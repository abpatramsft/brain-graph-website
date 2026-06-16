---
title: "Validating LLM-generated edges at scale"
date: 2026-06-09
category: Engineering
description: "The consistency checks that keep a self-maintained graph free of hallucinated links."
tags: [validation, quality, graph-rag]
---

The enrichment step is where Brain Graph Framework earns its keep — and where it is most
tempting for a model to invent a connection that sounds plausible but does not
exist. A self-maintained graph is only trustworthy if every edge can be proven.

## The failure mode

LLMs are confident pattern-matchers. Ask one to relate two tables and it will
happily assert `orders.region_id → regions.id` even when `regions` has no `id`
column. Left unchecked, these **hallucinated edges** quietly poison retrieval.

## Checks that actually catch them

We run validation as a quality-control skill on every enrichment pass:

- **Endpoint existence** — both nodes of an edge must resolve to real files.
- **Field existence** — referenced columns must appear in the node's schema.
- **Type sanity** — a `joins-to` edge must connect two `table` nodes.
- **Symmetry** — declared inverse edges must agree on both ends.
- **Frontmatter conformance** — every node validates against OKF v0.1.

## Make it cheap to re-run

Validation is not a one-time gate; it runs continuously. Keeping it fast keeps
it honest:

```bash
okf validate --bundle ./brain --strict
# ✓ 412 nodes · 1,038 edges
# ✗ 3 edges reference missing fields  → quarantined
```

Anything that fails is **quarantined**, not deleted — flagged for review rather
than silently dropped. The graph stays clean, the audit trail stays intact, and
your agents never traverse an edge no one can vouch for.
