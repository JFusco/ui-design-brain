# UI Design Brain — agent guide

## Project scope

`ui-design-brain` is the single source of truth for **one** agent skill — a catalog of canonical UI component patterns. All catalog content lives under `skills/ui-design-brain/` and nowhere else:

- `SKILL.md` — skill entry point (frontmatter + resolve-and-load workflow)
- `index.md` — flat list of all canonical component names (first hop)
- `patterns-manifest.json` — top-level JSON array of `{ name, slug, aliases, file }`; `slug == kebab(name) == filename`
- `patterns/<slug>.md` — one guidance file per pattern

Pattern-authoring templates live in `skills/_meta/` (sibling of the skill) — authoring-only: never loaded at runtime or projected.

This repository owns canonical names, slugs, aliases, contextual disambiguation, and bounded product guidance. It does not own accessibility semantics, applicability, evidence routes, or UI-pattern-to-accessibility-pattern mappings. Accessibility-adjacent prose remains informative and non-normative until consumer parity allows it to be removed; normative obligations come from `@verndale/accessibility-standards`.

Everything outside `skills/` is repo tooling (commits, release, CI). See [README.md](README.md) ("Where to find things") and [CONTRIBUTING.md](CONTRIBUTING.md) for the long-form detail.


## Code and folder structure

Keep patterns and their manifest together under `skills/ui-design-brain/`.
Keep command entry points in `bin/`, catalog logic in `lib/`, graph tools
in `scripts/graph/` and tests in `scripts/tests/`.

Keep files focused on one responsibility. Follow the surrounding folder
layout and naming conventions. Split independent behavior into its own file
and test it at the boundary it changes.

### Project workflows

[Verification](#development-and-verification) · [Git delivery](#git-delivery-flow) · [Knowledge graph](#knowledge-graph-and-repository-wiki-operations) · [Context wiki](#context-wiki-navigation)

This project uses its own catalog graph. Graphify is not configured here.

## Editing this skill

**Whenever you edit, add, or change anything under `skills/ui-design-brain/`, follow Anthropic's agent-skill best practices and run its checklist before considering the change done:**
<https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices>

The practices that bite for this markdown-only catalog skill:

- **Frontmatter (`SKILL.md`)** — `name`: lowercase letters/numbers/hyphens only, ≤64 chars, no `anthropic`/`claude`, no XML. `description`: third person, ≤1024 chars, states both *what it does* and *when to use it*.
- **Concise** — keep the `SKILL.md` body under 500 lines; don't explain things the agent already knows.
- **Progressive disclosure, one level deep** — `SKILL.md` → `index.md` / `patterns-manifest.json` / `patterns/<slug>.md`. Don't add deeper nested reference chains.
- **TOC for long files** — any `patterns/*.md` over ~100 lines gets a contents list at the top so partial reads still see the full scope.
- **Consistent terminology; no time-sensitive info** — one term per concept; no "before/after <date>" phrasing in skill content (use an "old patterns" `<details>` block if history is needed).
- **Concrete examples; one sensible default over a menu of options.**
- **Forward slashes in all paths.**

## Catalog integrity (manifest is the source of truth)

`patterns-manifest.json` is required and authoritative for canonical names and aliases. A missing, malformed, or non-array manifest fails graph validation before generated artifacts are written. When you add/rename/realias a pattern, update **all** of these together — they drift easily:

1. `patterns-manifest.json` entry (`name`, `slug`, `aliases`, `file`)
2. `index.md` canonical-component list
3. `patterns/<slug>.md` — create it from `skills/_meta/_pattern-template.md`; its `**Also known as:**` line must match the manifest entry's aliases, in manifest order
4. the pattern count in `README.md`
5. if the alias is **context-scoped** (an object-form `{ name, context }` entry), mirror it into `index.md`'s **Context-scoped aliases** table
6. when names, slugs, aliases, or manifest membership changed, advance `CATALOG_AUTHORITY_VERSION` and pin the builder-reported parsed-manifest digest together
7. run `pnpm catalog:build` to refresh the generated source manifest

The alias/name/count fields (steps 1–5) are maintained **by hand**. The catalog builder validates schema shape, stable IDs, exact manifest/file membership, and digest freshness. The graph build also emits a `catalogs` edge from the manifest to each `patterns/<slug>.md` and fails on dangling files. `pnpm catalog:check` and `pnpm graph:check` enforce both contracts in hooks and CI.

## Authoring a pattern file (`patterns/<slug>.md`)

`skills/_meta/` is authoritative for pattern structure. When creating or editing a pattern, **copy `skills/_meta/_pattern-template.md` to `skills/ui-design-brain/patterns/<slug>.md`** and follow `skills/_meta/_sections.md`, then complete the Catalog-integrity steps above. (`skills/_meta/` is authoring-only — never loaded at runtime or projected.)

## Development and verification

Use Node 24.14+ and the pnpm version pinned in `package.json` via Corepack.
Run `pnpm install --frozen-lockfile`. After catalog changes, run
`pnpm catalog:build`. Run `pnpm run verify:ci` for lint, catalog and
projection tests, the packed offline fixture and graph and wiki checks.

## Commit message standard

Use `type(scope): action` with a lowercase scope and an imperative subject
of at most 50 characters. Separate the body with a blank line and wrap
body and footer lines at 72 characters. Commitlint checks local messages,
PR titles and the commit range in CI.

## Git delivery flow

For Office assignments, follow the supplied instructions. The Office owns
publication and closeout. For interactive delivery, use these steps.

1. Start from current `main`. In a safe checkout, switch to `main` and run
   `git pull --ff-only`. If the checkout is busy or has local work, fetch
   `origin/main` and use a clean, isolated worktree. Preserve unrelated edits.
2. Create one actionable issue with existing labels
   using `github-issue-creator`, or reuse the issue the request names.
   Read back the saved issue and labels before creating the branch.
3. Create `codex/<issue-number>-<short-slug>` from the updated base.
4. Implement only the issue scope. Run focused tests and `pnpm run verify:ci`.
5. Review the staged diff. Commit only intended files with a scoped
   Conventional Commit and push the issue branch. Never bypass hooks,
   failing checks or branch protection. Never push directly to `main`.
6. Use a conventional title and the exact `.github/pull_request_template.md`
   headings in order. Replace placeholders, include `Closes #<issue-number>`,
   record checks, risks and rollback, and complete the checklist. Run
   `pnpm run lint:pr` before opening the PR against `main`. Read back the
   saved title, body, issue link and head.
7. Resolve review findings and verify required checks on the current PR
   head. Repeat after edits. The Office merges board-delivered PRs after
   review and checks pass. Only The Office merges Pin Courier and retained
   Dependabot PRs. For interactive repository maintenance, leave the PR open
   for review. Do not merge it. Retrospective actions follow the exception below.
8. Verify the merged PR, head, issue closure and board status. Remove only
   this delivery’s local and remote branches whose tips match the merged
   head, clean temporary worktrees and scratch files. Preserve dirty,
   advanced, unmerged or unrelated work and retained evidence.

## Release exceptions

Project-retrospective action-owned PRs merge after required checks by
default. Honor an explicitly selected stop at the PR or working tree.
Never tag or publish manually. Release runs only after Quality succeeds
on a push to `main`.

Never edit generated consumer projections directly. Change the catalog
here. A reviewed release can publish an immutable version for consumers
to pin.

## Knowledge graph and repository wiki operations

The repo carries a deterministic **knowledge graph** — over the manifest, patterns, root docs, and the wiki — computed from source in memory, plus a **context wiki** (`wiki/` — journal, topics, plans) recording *why the repo is the way it is*. Both are ported from `@verndale/ai-orchestration`. Details: [`scripts/graph/README.md`](scripts/graph/README.md) and [`wiki/MECHANICS.md`](wiki/MECHANICS.md).

- `pnpm graph:check` — 17-case freshness + integrity gate (check-only CI/pre-push backstop for the pre-commit rebuild).

- **Query GitHub evidence unambiguously:** use a full URL, `owner/repo PR #123`, `owner/repo issue #123`, or `owner/repo#123`. Never query a bare `#123`; evidence resolves to the existing page that cites it, not a live GitHub node.
- **Catalog and wiki wiring:** use `node scripts/wiki/navigate.cjs` for the exact relationship route. Open authored Markdown in Obsidian for visual exploration.

Merge sync writes the journal entry for every merged pull request with a substantive change; after executing a plan, follow `wiki/MECHANICS.md` (journal entry + archived plan + topic Decisions) in the same delivery. Executed plans are archived with `pnpm wiki:archive-plan`; merge and issue workflows reconcile repo-qualified citations into Markdown and graph nodes derive offline `githubRefs` from them. Slack ingestion is intentionally **not** part of this subsystem.

<!-- wiki-skill:start -->
## Context wiki navigation

Use `wiki/` as this repository's existing context source. Never bulk-load that directory.

- For an exact current-code, file, symbol, or command question, inspect the named source or use targeted source `rg`; do not load history.
- For a direct single-topic history or rationale question, start at `wiki/INDEX.md` when it exists and open only the page it routes to.
- Only for a cross-page why, wiring, ownership, or impact question, run `node scripts/wiki/navigate.cjs --wiki-root "wiki" --intent why --query "<terms>"` before opening wiki pages. Use `wiring` for ownership/dependencies and `impact` for change scope.
- Query with exact slugs, identifiers, symbols, or repository-qualified GitHub references. Never use a bare issue or PR number such as `#123`.
- When both endpoints are known, use exact `--from` and `--to` node IDs.
- Trust the router's deterministic weighted shortest route, which accounts for relationship cost, hubs, and page bytes. Open only its itinerary; never add candidates, neighbors, or adjacent pages.
- Read itinerary pages sequentially, never speculatively in parallel, and stop as soon as the answer is grounded.
- If resolution is ambiguous, rerun with one returned exact ID; never open every candidate.
- Never use `grep`, `find`, or recursive `rg` as initial wiki discovery. After a router miss, run at most one root-scoped exact search: `rg -n --fixed-strings "<exact term>" wiki/`. If it fails, inspect one known source path or ask one focused question; never widen the search.
- Use the in-memory router for cross-page relationships.
- This installation owns navigation only. Preserve this repository's existing wiki authoring, validation, hooks, and workflows.

This managed block is shared by Codex, Cursor, and Claude (via `@AGENTS.md` in `CLAUDE.md`).
<!-- wiki-skill:end -->
