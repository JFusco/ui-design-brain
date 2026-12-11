---
date: 2026-12-08
topics: [packaging-and-distribution]
plan: none
pr: https://github.com/jfusco/ui-design-brain/pull/186
issue: https://github.com/JFusco/ui-design-brain/issues/184
issues: ["https://github.com/jfusco/ui-design-brain/issues/184"]
---
# Guard every pnpm workflow against obsolete provisioning

## Why

The workflow-pin regression accepted either `corepack prepare pnpm@11.1.1 --activate` or `corepack enable && corepack install`, and it omitted Release. Passing checks therefore could not show that a workflow had not restored a hard-coded pnpm version. [Issue](https://github.com/JFusco/ui-design-brain/issues/184)

## What

- `scripts/tests/wiki-standard.test.cjs` discovers every workflow that mentions pnpm and requires the discovered set to equal the declared list (Commitlint, Quality, Release, wiki check, issue sync and merge sync).
- Each listed workflow must run `corepack enable && corepack install` before its first pnpm command. The test rejects `corepack prepare`, `corepack use`, global Corepack installs, `pnpm@<version>`, `pnpm/action-setup`, npm/npx pnpm installs and pnpm-version variables.
- A fixture test proves that each obsolete alternative fails the guard.

## Ruled out

- Documentation-only guidance: it does not fail CI when a workflow regresses.
- A hand-maintained workflow list without discovery: a new pnpm workflow could skip the guard.
