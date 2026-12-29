---
aliases: [knowledge graph, context wiki, pattern graph, sigma.js viewer, plan capture]
---
# Knowledge graph & context wiki — Design History

The deterministic catalog and wiki relationship model, originally ported from ai-orchestration. The standalone viewer was retired in favor of Obsidian.

## Current state

- Both wiki writers are active under the verified JFusco credential. Wiki integrity offers an explicit `verify_bot` manual audit; normal push/PR checks receive no bot credential. Optional wiki AI remains disabled.

- `pnpm graph:check` computes the catalog, root documentation and wiki relationship model directly in memory. It checks determinism, dangling endpoints, routing policy and retired-summary links.
- Node types: `root-doc`, `skill`, `skill-index`, `manifest`, `ui-pattern`, `wiki-*`. Edges: `catalogs`, `see-also`, `references`, `links-to`, `topic`, `plan`, `covers`. The `catalogs` edge (manifest → each pattern) doubles as the catalog integrity gate.
- The manifest is required and its catalog membership is validated. Topic, plan, and `covers` declarations remain in the graph when unresolved so one shared dangling-edge predicate fails loudly. Malformed plan paths also dangle instead of being discarded; `none`/`pending` sentinels and normalized `plans/`/`wiki/plans/` paths remain valid.
- The pre-commit wiki reminder is advisory. Pre-push and CI run the check-only relationship integrity contract; wiki bots publish authored Markdown.
- The context wiki captures executed plans (Codex + Claude), GitHub PRs, and GitHub issues. Canonical repo-qualified `githubRefs` stay on the Markdown nodes that cite them, so the offline navigator can resolve and route evidence without GitHub nodes, PR snapshots, or a live API. Slack ingestion is deliberately excluded.
- `Quality / quality`, `Commit message lint / commitlint`, `Wiki integrity / check`, `Sync context wiki / sync`, and `Sync wiki issue state / sync` are the canonical checks. Merge reconciliation is a guarded bot PR with manual replay; issue refresh caches repeated repository-and-number lookups and annotates a line only when every cited issue is confirmed closed.
- Direct single-topic history starts at `wiki/INDEX.md`; the byte-costed navigator is reserved for cross-page why, wiring, and impact questions.
- Fence-aware evidence and Markdown-link extraction track delimiter length, and issue refresh refuses symlinked pages or wiki roots. Reconciliation validates the PR URL, repository, number, paths, and commits before writes; writer branches are fetched for lease-safe updates and closed unmerged review PRs are reopened. CLI routing applies byte weighting, URL suffix normalization, explicit authority, and fail-closed policy checks.

## Decisions

- 2026-12-29 — chore(deps): bump actions/setup-node action to v7 [skip release] ([jfusco/ui-design-brain PR #241](https://github.com/jfusco/ui-design-brain/pull/241))
- 2026-12-29 — chore(deps): bump actions/checkout action to v7 [skip release] ([jfusco/ui-design-brain PR #239](https://github.com/jfusco/ui-design-brain/pull/239))
- 2026-12-29 — chore(deps): bump actions/cache action to v6 [skip release] ([jfusco/ui-design-brain PR #238](https://github.com/jfusco/ui-design-brain/pull/238))
- 2026-12-29 — chore(deps): bump @semantic-release/commit-analyzer to v14 [skip release] ([jfusco/ui-design-brain PR #228](https://github.com/jfusco/ui-design-brain/pull/228))
- 2026-12-21 — ci(wiki): recover temporary merge failures ([jfusco/ui-design-brain PR #218](https://github.com/jfusco/ui-design-brain/pull/218))
- 2026-12-21 — [Wiki merge recovery](../journal/2026-12-21-wiki-merge-recovery.md) — retry temporary reads and verify merge outcomes.

- 2026-12-20 — chore(wiki): retire generated relationship artifacts ([jfusco/ui-design-brain PR #211](https://github.com/jfusco/ui-design-brain/pull/211))
- 2026-12-15 — fix(release): coordinate npm and automated merges ([jfusco/ui-design-brain PR #197](https://github.com/jfusco/ui-design-brain/pull/197))
- 2026-12-11 — ci(wiki): auto-merge wiki PRs [skip release] ([jfusco/ui-design-brain PR #190](https://github.com/jfusco/ui-design-brain/pull/190))
- 2026-12-04 — chore(ci): provision pinned pnpm [skip release] ([jfusco/ui-design-brain PR #178](https://github.com/jfusco/ui-design-brain/pull/178))
- 2026-12-03 — fix(wiki): scope pending journal evidence ([jfusco/ui-design-brain PR #172](https://github.com/jfusco/ui-design-brain/pull/172))
- 2026-12-03 — [Scope wiki evidence to its owning merge](../journal/2026-12-03-scope-wiki-journal-evidence.md). A replay uses the journal’s existing PR evidence to reconcile closing issues.

- 2026-12-02 — chore(deps): pin dependencies [skip release] ([jfusco/ui-design-brain PR #108](https://github.com/jfusco/ui-design-brain/pull/108))
- 2026-11-05 — ci(commitlint): refuse drafts and skip wiki releases ([jfusco/ui-design-brain PR #99](https://github.com/jfusco/ui-design-brain/pull/99))
- 2026-11-04 — ci(wiki): restore verified personal wiki automation ([jfusco/ui-design-brain PR #87](https://github.com/jfusco/ui-design-brain/pull/87))
- 2026-11-03 — The personal BOT_TOKEN passed the read-only audit, then both writers were enabled. The merge writer created reviewed PR #86 from PR #85; issue refresh completed without changes. Both retained their existing branch/PR model and optional AI stayed disabled ([JFusco/ui-design-brain PR #86](https://github.com/JFusco/ui-design-brain/pull/86), [journal](../journal/2026-11-03-restore-personal-wiki-writers.md)).

- 2026-11-03 — Add an explicit manual, read-only BOT_TOKEN audit to Wiki integrity before restoring personal-account writers. Verify repository-owner identity and push access without exposing credentials; retain the existing review branches and disabled AI ([JFusco/ui-design-brain issue #84](https://github.com/JFusco/ui-design-brain/issues/84), [journal](../journal/2026-11-03-restore-personal-wiki-writers.md)).

- 2026-09-29 — fix(ci): gate Release on unreleased history ([verndale/ui-design-brain PR #79](https://github.com/verndale/ui-design-brain/pull/79))
- 2026-09-29 — fix(ci): preserve main Quality release handoff ([verndale/ui-design-brain PR #76](https://github.com/verndale/ui-design-brain/pull/76))
- 2026-09-29 — ci(git): scope wiki quality and validate PR bodies ([verndale/ui-design-brain PR #73](https://github.com/verndale/ui-design-brain/pull/73))
- 2026-09-29 — chore(git): standardize repository delivery ([verndale/ui-design-brain PR #68](https://github.com/verndale/ui-design-brain/pull/68))
- 2026-09-29 — Wiki issue-state reconciliation now runs Mondays at 11:30 UTC with manual replay retained ([journal](../journal/2026-09-28-git-delivery-standard.md)).
- 2026-09-28 — Repository delivery uses labeled issues, updated-main branches, standalone Commitlint, deterministic PR bodies, and open PR review; release follows successful Quality at the tested revision ([issue #67](https://github.com/verndale/ui-design-brain/issues/67), [plan](../plans/2026-09-29-standardize-git-delivery-in-ui-design-brain--02e08425b49a.md), [journal](../journal/2026-09-28-git-delivery-standard.md)).

- 2026-08-31 — ci(release): standardize package workflow ([verndale/ui-design-brain PR #54](https://github.com/verndale/ui-design-brain/pull/54))
- 2026-08-30 — feat(projector): add deterministic UI projections ([verndale/ui-design-brain PR #49](https://github.com/verndale/ui-design-brain/pull/49))
- 2026-08-24 — Replaced generic hand-authored traversal prose with the canonical headless managed block while retaining the Brain catalog graph, evidence, authoring, and maintainer boundaries outside it ([plan](../plans/2026-08-24-deterministic-route-first-wiki-guidance-and-pr-127-recovery.md), [journal](../journal/2026-08-24-deterministic-agent-wiki-guidance.md)).
- 2026-08-24 — fix(wiki): harden post-rollout graph contracts ([verndale/ui-design-brain PR #44](https://github.com/verndale/ui-design-brain/pull/44))
- 2026-08-23 — Standardized offline repo-qualified GitHub evidence, byte-aware routing, safe viewer links, wiki hooks, and five workflow identities against ai-orchestration while retaining the Brain catalog graph model and viewer behavior ([issue #43](https://github.com/verndale/ui-design-brain/issues/43), [plan](../plans/2026-08-23-standardize-wiki-actions-and-evidence-routing.md), [journal](../journal/2026-08-23-standardize-wiki-actions-and-evidence-routing.md)).
- 2026-08-22 — chore(tooling): standardize quality gates ([PR #41](https://github.com/verndale/ui-design-brain/pull/41))
- 2026-08-22 — Standardized blocking lint/push/PR gates while keeping curated graph writes lifecycle-only and advisory; ported required-input, unresolved-edge, root-relative, discovery, server, and viewer safeguards without changing the Brain graph schema, palette, or port ([issue #40](https://github.com/verndale/ui-design-brain/issues/40), [plan](../plans/2026-08-22-standardize-brain-quality-and-graph-lifecycle.md), [journal](../journal/2026-08-22-standardize-quality-and-graph-lifecycle.md)).
- 2026-08-08 — feat(ui-design-brain): Clarify Hero and Alert message boundaries ([PR #38](https://github.com/verndale/ui-design-brain/pull/38))
- 2026-08-08 — feat(ui-design-brain): Add Mega menu pattern and update documentation ([PR #36](https://github.com/verndale/ui-design-brain/pull/36))
- 2026-08-08 — feat(ui-design-brain): Add Media object pattern ([PR #33](https://github.com/verndale/ui-design-brain/pull/33))
- 2026-08-07 — feat(ui-design-brain): Add Logo bar pattern ([PR #28](https://github.com/verndale/ui-design-brain/pull/28))
- 2026-08-07 — feat(ui-design-brain): Add Testimonial alias to Quote ([PR #27](https://github.com/verndale/ui-design-brain/pull/27))
- 2026-08-06 — feat(ci): Update documentation and workflow configurations ([PR #24](https://github.com/verndale/ui-design-brain/pull/24))
- 2026-08-03 — feat(ui-design-brain): Add in-page navigation pattern and update catalog ([PR #21](https://github.com/verndale/ui-design-brain/pull/21))
- 2026-07-31 — feat(ui-design-brain): Update UI design patterns with new aliases ([PR #18](https://github.com/verndale/ui-design-brain/pull/18))
- 2026-07-23 — fix(ui-design-brain): Update Stepper canonical description in index.md ([PR #15](https://github.com/verndale/ui-design-brain/pull/15))
- 2026-07-23 — feat(ui-design-brain): Add new UI patterns and update documentation ([PR #12](https://github.com/verndale/ui-design-brain/pull/12))
- 2026-07-23 — feat(ci): Add workflows for knowledge graph and wiki sync ([PR #9](https://github.com/verndale/ui-design-brain/pull/9))
- 2026-07-23 — Ported the knowledge-graph + wiki subsystem from ai-orchestration — full faithful port (routing + auto-generated connections in, pre-commit rebuild, dormant opt-in AI); Slack excluded ([plan](../plans/2026-07-23-port-knowledge-graph-wiki-subsystem.md), [journal](../journal/2026-07-23-knowledge-graph-wiki-subsystem.md), [issue #8](https://github.com/verndale/ui-design-brain/issues/8)).

## Markdown navigation and Obsidian

The repository retired the standalone wiki viewer and generated relationship summaries. Agent navigation derives its reading itinerary directly from authored Markdown, with existing catalog relationships retained where applicable. Wiki integrity validates the live relationship model; links to retired summaries must be migrated to the relevant authored pages. The personal Obsidian reader mirrors the context wiki from committed project history. Existing published knowledge and package readers retain their own sources. [Migration issue](https://github.com/JFusco/ui-design-brain/issues/210).
