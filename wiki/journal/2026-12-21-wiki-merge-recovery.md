---
date: 2026-12-21
topics: [graph-wiki-subsystem]
plan: plans/2026-12-21-recover-wiki-merges-after-temporary-read-failures--08108e0f3749.md
pr: https://github.com/jfusco/ui-design-brain/pull/218
issue: https://github.com/JFusco/ui-design-brain/issues/217
issues: ["https://github.com/jfusco/ui-design-brain/issues/217"]
---
# Recover wiki merges after temporary read failures

## Why
- Scheduled discovery shared the same user quota and minute across repositories.
- A merge can complete before its response arrives.

## What changed
Spread hourly discovery and retry transient repository reads twice. Preserve the generated connections exclusion and confirm the exact merge result before reporting success.

## Files
- `scripts/wiki/merge-wiki-sync.cjs`
- `scripts/wiki/lib/merge-reads.cjs`
