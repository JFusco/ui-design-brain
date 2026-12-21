---
status: implemented
executed: 2026-12-21
date: 2026-12-21
evidence:
  - "scripts/wiki/lib/merge-reads.cjs"
source_tool: codex
source: "quiet-wiki.md"
topics: [graph-wiki-subsystem]
---
# Recover wiki merges after temporary read failures
Stagger hourly sweeps. Isolate discovery reads and limit retries. Verify ambiguous merge responses without replay and retain generated-file exclusions.
