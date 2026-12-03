---
date: 2026-12-03
topics: [graph-wiki-subsystem]
plan: none
pr: https://github.com/jfusco/ui-design-brain/pull/172
issue: https://github.com/JFusco/ui-design-brain/issues/171
issues: ["https://github.com/jfusco/ui-design-brain/issues/171"]
---
# Scope wiki evidence to its owning merge

## Why

A dependency update that changed no journal files attached its PR and issue to the July Stat entry. A second dependency update proposed another attribution for the same entry.

## What changed

Merge sync fills pending evidence in journals changed by the merge. Replay can refresh closing issues in a journal that already cites the exact PR. The Stat journal now links to the commit that introduced it.

## Files

- `scripts/wiki/on-merge-sync.cjs`
- `scripts/tests/wiki-standard.test.cjs`
- `wiki/journal/2026-07-30-add-stat-pattern.md`
