# Plan Audit

Every agent plan executed for this repo, gathered from Claude plan stores and Codex sessions, with whether it actually shipped. Implemented and partial plans are archived here (linked); not-implemented, superseded, and out-of-scope plans are listed for the record and stay at their source on disk.

## Contents

- Status legend
- Plans

## Status legend

- **implemented** — substantially shipped (deltas noted in the archived file's `audit_note`).
- **partial** — a subset shipped; the rest never landed.
- **superseded** — replaced by a later plan before shipping as written.
- **not-implemented** — nothing shipped; may still be actionable.
- **out-of-scope** — targets another repo/product.
- **not-verified** — recovered by `pnpm wiki:find-plans --archive`; nobody has checked yet whether it shipped.

Totals: 18 implemented · 1 partial (19 plans).

## Plans

| Date | Plan | Status | Evidence | Topics |
| --- | --- | --- | --- | --- |
| 2026-08-30 | [Deterministic UI Design Brain projections for COS and ai-orchestration](2026-08-30-deterministic-ui-design-brain-projections.md) | partial | [verndale/ui-design-brain issue #47](https://github.com/verndale/ui-design-brain/issues/47), working-tree implementation and tests; PR pending, [verndale/ui-design-brain PR #49](https://github.com/verndale/ui-design-brain/pull/49), [verndale/ui-design-brain PR #52](https://github.com/verndale/ui-design-brain/pull/52), [verndale/ui-design-brain PR #54](https://github.com/verndale/ui-design-brain/pull/54) | component-catalog, packaging-and-distribution |
| 2026-07-23 | [Port the knowledge-graph + wiki subsystem into ui-design-brain](2026-07-23-port-knowledge-graph-wiki-subsystem.md) | implemented | [PR #9](https://github.com/verndale/ui-design-brain/pull/9) | graph-wiki-subsystem |
| 2026-06-13 | [Plan: Align `AGENTS.md` with AGENTS.md best practices (+ record the references in CONTRIBUTING)](2026-06-13-align-agents-md-with-agents-md-best-practices.md) | implemented | — | agents-guidance |
| 2026-06-12 | [Plan: De-duplicate `ui-design-brain` via the `skills` CLI (vercel-labs/skills)](2026-06-12-dedupe-ui-design-brain-via-skills-cli-plan.md) | implemented | — | packaging-and-distribution |
| 2026-06-11 | [Plan: Finalize ui-design-brain extraction (vendor-only, npm + sync)](2026-06-11-finalize-ui-design-brain-npm-package-vendoring.md) | implemented | — | packaging-and-distribution |
| 2026-06-11 | [Plan: Extract `@verndale/ui-design-brain` into its own published repo](2026-06-11-extract-ui-design-brain-into-published-npm-package-plan.md) | implemented | [PR #9](https://github.com/verndale/ui-design-brain/pull/9) | packaging-and-distribution |
| 2026-07-23 | [ui-design-brain: close catalog gaps observed in consuming repos](2026-07-23-ui-design-brain-close-catalog-gaps-observed-in-consuming-rep.md) | implemented | [PR #12](https://github.com/verndale/ui-design-brain/pull/12) | component-catalog |
| 2026-07-23 | [Fix the stale Stepper canonical row in the context-scoped aliases table](2026-07-23-fix-the-stale-stepper-canonical-row-in-the-context-scoped-al.md) | implemented | [PR #15](https://github.com/verndale/ui-design-brain/pull/15) | — |
| 2026-08-22 | [Standardize Brain quality and graph lifecycle](2026-08-22-standardize-brain-quality-and-graph-lifecycle.md) | implemented | working tree implementation for issue #40, [PR #41](https://github.com/verndale/ui-design-brain/pull/41) | graph-wiki-subsystem |
| 2026-08-23 | [Standardize wiki actions and evidence routing](2026-08-23-standardize-wiki-actions-and-evidence-routing.md) | implemented | [issue #43](https://github.com/verndale/ui-design-brain/issues/43), PR pending, [verndale/ui-design-brain PR #44](https://github.com/verndale/ui-design-brain/pull/44) | graph-wiki-subsystem |
| 2026-08-24 | [Deterministic, Route-First Wiki Guidance and PR 127 Recovery](2026-08-24-deterministic-route-first-wiki-guidance-and-pr-127-recovery.md) | implemented | canonical headless AGENTS.md block installed with zero-drift dry run, [verndale/ui-design-brain PR #46](https://github.com/verndale/ui-design-brain/pull/46) | graph-wiki-subsystem |
| 2026-09-29 | [Standardize Git delivery in ui-design-brain](2026-09-29-standardize-git-delivery-in-ui-design-brain--02e08425b49a.md) | implemented | issue #67, [verndale/ui-design-brain PR #68](https://github.com/verndale/ui-design-brain/pull/68) | graph-wiki-subsystem, packaging-and-distribution |
| 2026-11-02 | [Transfer UI Design Brain with its history intact](2026-11-02-transfer-ui-design-brain-with-its-history-intact.md) | implemented | https://github.com/verndale/ui-design-brain/issues/81, [JFusco/ui-design-brain PR #82](https://github.com/JFusco/ui-design-brain/pull/82), OIDC-only release v1.18.4 verified in [JFusco/ui-design-brain issue #83](https://github.com/JFusco/ui-design-brain/issues/83), [jfusco/ui-design-brain PR #85](https://github.com/jfusco/ui-design-brain/pull/85), wiki writers restored in [JFusco/ui-design-brain issue #84](https://github.com/JFusco/ui-design-brain/issues/84), [jfusco/ui-design-brain PR #87](https://github.com/jfusco/ui-design-brain/pull/87) | packaging-and-distribution |
| 2026-11-08 | [Harden publisher release maintenance](2026-11-08-harden-publisher-release-maintenance.md) | implemented | scripts/semantic-release-analyzer.cjs, scripts/tests/release-policy.test.cjs, [jfusco/ui-design-brain PR #105](https://github.com/jfusco/ui-design-brain/pull/105) | packaging-and-distribution |
| 2026-12-04 | [Provision the UI Design Brain manifest pin in CI](2026-12-04-provision-the-ui-design-brain-manifest-pin-in-ci.md) | implemented | [jfusco/ui-design-brain PR #178](https://github.com/jfusco/ui-design-brain/pull/178) | packaging-and-distribution |
| 2026-12-14 | [Coordinate npm releases with automated merges](2026-12-14-coordinate-npm-releases-with-automated-merges--00acd13ce66e.md) | implemented | scripts/release/coordinate.cjs, [jfusco/ui-design-brain PR #197](https://github.com/jfusco/ui-design-brain/pull/197) | packaging-and-distribution |
| 2026-12-14 | [Wait for delayed npm provenance](2026-12-14-wait-for-delayed-npm-provenance--a98051d164e0.md) | implemented | scripts/release/wait-for-attestation.cjs, [jfusco/ui-design-brain PR #201](https://github.com/jfusco/ui-design-brain/pull/201) | packaging-and-distribution |
| 2026-12-21 | [Recover wiki merges after temporary read failures](2026-12-21-recover-wiki-merges-after-temporary-read-failures--08108e0f3749.md) | implemented | scripts/wiki/lib/merge-reads.cjs, [jfusco/ui-design-brain PR #218](https://github.com/jfusco/ui-design-brain/pull/218) | graph-wiki-subsystem |
| 2027-01-01 | [Keep authoring rules outside the published skill](2027-01-01-pattern-authoring.md) | implemented | scripts/tests/instructions.test.mjs, https://github.com/JFusco/ui-design-brain/issues/262, [jfusco/ui-design-brain PR #263](https://github.com/jfusco/ui-design-brain/pull/263) | agents-guidance |
