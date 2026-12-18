---
topics: [packaging-and-distribution]
date: 2026-12-14
pr: https://github.com/jfusco/ui-design-brain/pull/201
plan: plans/2026-12-14-wait-for-delayed-npm-provenance--a98051d164e0.md
issue: https://github.com/JFusco/ui-design-brain/issues/199
issues: ["https://github.com/jfusco/ui-design-brain/issues/199"]
---
# Wait for delayed npm provenance

## Why

A short retry window can turn a successful npm release into a missed notification.

## What changed

npm can expose a package before its signed attestation reaches every registry reader. During post-publication verification, an HTTP 404 for that exact attestation now triggers bounded reads. Checks pause for 5, 10 and 20 seconds and then at most 30 seconds until the ten-minute deadline. Other errors keep their existing handling. A timeout records the observed commit, version and missing URL. Verify the original signature and digest before any notification recovery. Never republish to recover a missing proof.

## Files

- [Bounded reader](../../scripts/release/wait-for-attestation.cjs)
- [Fake clock tests](../../scripts/release/attestation-contract.mjs)
- [Release procedure](../topics/packaging-and-distribution.md)
- [Plan](../plans/2026-12-14-wait-for-delayed-npm-provenance--a98051d164e0.md)

## Follow-ups

Confirm the next normal release and Pin Courier delivery independently.
