---
topics: [graph-wiki-subsystem]
pr: https://github.com/jfusco/ui-design-brain/pull/211
issue: https://github.com/JFusco/ui-design-brain/issues/210
issues: ["https://github.com/jfusco/ui-design-brain/issues/210"]
---
# Retire the wiki viewer

## Why

Obsidian provides personal visual exploration of the context wiki. Committed viewer output creates redundant changes and merge conflicts.

## What changed

Agent routing and integrity checks now derive the relationship model directly from authored files. The viewer, generated connection summaries and generation lifecycle were removed. The wiki index links to its authored topic pages, and existing project-specific routes and publication rules remain available.

## Evidence

- [Migration issue](https://github.com/JFusco/ui-design-brain/issues/210)
- [Context wiki navigation](../topics/graph-wiki-subsystem.md)
- Repository wiki integrity and navigation checks accompany delivery.
