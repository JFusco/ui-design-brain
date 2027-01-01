---
date: 2027-01-01
topics: [agents-guidance]
plan: plans/2027-01-01-pattern-authoring.md
pr: https://github.com/jfusco/ui-design-brain/pull/263
issue: https://github.com/JFusco/ui-design-brain/issues/262
issues: ["https://github.com/jfusco/ui-design-brain/issues/262"]
---
# Keep authoring rules outside the published skill

## Why

- The product directory determines which patterns consumers receive.
- A contributor starting in a projection test needs the same catalog rules.
- The package also contains executable code and schemas.

## What changed

Route authors to the parent directory and keep accessibility obligations
with the accessibility contracts. Validate the local pair and root link.
See [JFusco/ui-design-brain issue #262](https://github.com/JFusco/ui-design-brain/issues/262).

## Files

`AGENTS.md`, `skills/AGENTS.md`, `skills/CLAUDE.md` and `scripts/tests/instructions.test.mjs`.
