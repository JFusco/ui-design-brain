---
date: 2026-12-14
topics: [packaging-and-distribution]
plan: plans/2026-12-14-coordinate-npm-releases-with-automated-merges--00acd13ce66e.md
pr: https://github.com/jfusco/ui-design-brain/pull/197
issue: https://github.com/JFusco/ui-design-brain/issues/196
issues: ["https://github.com/jfusco/ui-design-brain/issues/196"]
---
# Coordinate npm releases with automated merges

## Why

- A wiki merge can advance main after the last check and prevent semantic-release from pushing its version commit.
- A later notification error requires separate evidence about the npm publication.

## What changed

The `npm-main-writers` queue serializes release and wiki merge jobs. The Quality gate remains independent. A substantive, successful main-push Quality run may carry only verified wiki descendants. A wiki-only trigger does not settle an earlier release obligation. The release workflow verifies the remote tag, GitHub Release, downloaded package and signed provenance before notification.

## Files

- [Release workflow](../../.github/workflows/release.yml)
- [Publication verification](../../scripts/release/publication.cjs)
- [Isolated release tests](../../scripts/release/contract-v1.mjs)

## Follow-ups

Check the next qualifying release and notification separately. A missing `npm-release-v1` record or incomplete publication requires the maintainer to check GitHub, npm and provenance within 15 minutes. Leave tags and published versions intact. If evidence conflicts, pause merges and reconcile completed effects before reverting the coordination change.

When main advances before publication, a stale job may return `waiting` only after identifying one pending Release for the new commit and rereading its identity. The job relinquishes its queue slot immediately. Follow the recorded run within 15 minutes and verify the package or analyzer decision. A cancellation or missing successor reopens the original release obligation.
