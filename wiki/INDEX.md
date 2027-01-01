# Context Wiki

Why this repo is the way it is: executed plans, decisions, and change history. Read this index first; open only the pages it routes to.

## Contents

- How to navigate
- Topics
- Journal
- Plans

## How to navigate

1. "Why is X like this / what's the design of X" → match X in Topics below; open that one page.
2. "What changed when / history of X" → scan the Journal lines below; open only matching entries.
3. "Was plan X implemented / what plans exist" → [plans/INDEX.md](plans/INDEX.md) is the audit table; archived plan files sit next to it.
4. Full plan detail behind a change → follow the plan link inside the journal entry or topic page.
5. "How does X wire to the rest of the catalog/wiki" → use `node scripts/wiki/navigate.cjs` with the wiring intent.
6. Cross-page rationale, wiring, or impact → agents silently use `scripts/wiki/navigate.cjs` with the matching intent. Query GitHub evidence with a full URL or repo-qualified form (`owner/repo PR #N`, `owner/repo issue #N`, `owner/repo#N`), never a bare number. Read the byte-costed itinerary in order and stop when answered.
7. Ambiguous route → use only the returned candidates or ask one focused question. No route → one targeted `rg` over `wiki/`, then the exact source path. Never load the whole wiki.

## Topics

<!-- One line per topic page: [Title](topics/<slug>.md) — hook. Keep alphabetical by slug. -->

- [Agent guidance](topics/agents-guidance.md) — how the repo's `AGENTS.md` and `CONTRIBUTING.md` are organized.
- [Component catalog](topics/component-catalog.md) — the canonical UI-pattern catalog: manifest, aliases, cross-references, and the exact-string resolution consumers depend on.
- [Knowledge graph & context wiki](topics/graph-wiki-subsystem.md) — the in-memory relationship model and context wiki, ported from ai-orchestration.
- [Packaging & distribution](topics/packaging-and-distribution.md) — how the catalog became a standalone published package that consumers vendor.

## Journal

- 2027-01-01 — [Keep authoring rules outside the published skill](journal/2027-01-01-pattern-authoring.md)

- 2026-12-29 — [chore(deps): bump actions/setup-node action to v7 [skip release]](journal/2026-12-29-chore-deps-bump-actions-setup-node-action-to-v7-skip-release.md) — stub, needs Why
- 2026-12-29 — [chore(deps): bump actions/checkout action to v7 [skip release]](journal/2026-12-29-chore-deps-bump-actions-checkout-action-to-v7-skip-release.md) — stub, needs Why
- 2026-12-29 — [chore(deps): bump actions/cache action to v6 [skip release]](journal/2026-12-29-chore-deps-bump-actions-cache-action-to-v6-skip-release.md) — stub, needs Why
- 2026-12-29 — [chore(deps): bump @semantic-release/commit-analyzer to v14 [skip release]](journal/2026-12-29-chore-deps-bump-semantic-release-commit-analyzer-to-v14-skip.md) — stub, needs Why
- 2026-12-29 — [chore(deps): bump @semantic-release/changelog to v8 [skip release]](journal/2026-12-29-chore-deps-bump-semantic-release-changelog-to-v8-skip-releas.md) — stub, needs Why
- 2026-12-28 — [chore(deps): bump actions/create-github-app-token action to v3.5.0 [skip release]](journal/2026-12-28-chore-deps-bump-actions-create-github-app-token-action-to-v3.md) — stub, needs Why
- 2026-12-21 — [Wiki merge recovery](journal/2026-12-21-wiki-merge-recovery.md) — retry temporary reads and verify merge outcomes.

- 2026-12-19 — [Retire the wiki viewer](journal/2026-12-19-retire-wiki-viewer.md) — live catalog and wiki navigation.

- 2026-12-14 — [Wait for delayed npm provenance](journal/2026-12-14-wait-for-npm-provenance.md) — keep notification tied to the signed original package.

- 2026-12-14 — [Coordinate npm releases](journal/2026-12-14-coordinate-npm-releases.md) — publish the tested revision once and verify notification separately.

- 2026-12-11 — [ci(wiki): auto-merge wiki PRs [skip release]](journal/2026-12-11-ci-wiki-auto-merge-wiki-prs-skip-release.md) — stub, needs Why
- 2026-12-08 — [Guard pnpm workflow provisioning](journal/2026-12-08-guard-workflow-pnpm-provisioning.md) — every pnpm workflow must use Corepack's manifest pin.
- 2026-12-03 — [Provision the manifest's pnpm pin](journal/2026-12-03-corepack-manifest-pin.md) — Corepack uses the exact package.json pin for workflow setup.

- 2026-12-03 — [Scope wiki evidence to its owning merge](journal/2026-12-03-scope-wiki-journal-evidence.md) — scope pending links to the merge’s changed journals.

- 2026-11-08 — [Suppress maintenance releases per commit](journal/2026-11-08-release-maintenance-policy.md) — Per-commit suppression and explicit notification results.

- 2026-11-05 — [Adopt Renovate dependency maintenance](journal/2026-11-05-adopt-renovate-maintenance.md) — Monday grouped devDependency and Actions updates via the shared maintenance preset; Pin Courier identity, not a branch prefix, exempts PR metadata lint; maintenance and wiki reconcile merges publish nothing of their own.

- 2026-11-04 — [Wait for the release tarball before notifying Renovate](journal/2026-11-04-wait-for-release-tarball.md) — require the npm tarball, not only the packument, before the Pin Courier dispatch.

- 2026-11-03 — [Notify the Renovate runner after each release](journal/2026-11-03-notify-renovate-runner.md) — wait for npm, then dispatch Pin Courier so consumers get update PRs within minutes.

- 2026-11-03 — [Restore personal wiki writers](journal/2026-11-03-restore-personal-wiki-writers.md) — audit inherited credentials before restoring reviewed wiki automation.

- 2026-11-03 — [Publish the first personal npm package](journal/2026-11-03-first-personal-npm-release.md) — verified unscoped registry delivery, passkey-approved OIDC, and bootstrap removal.

- 2026-11-03 — [Verify the personal repository transfer](journal/2026-11-03-verify-personal-transfer.md) — confirm preserved history and public access, update origin, and track npm publication separately.

- 2026-11-02 — [Prepare personal ownership and public distribution](journal/2026-11-02-personal-ownership-migration.md) — preserve history, move the checkout, prepare unscoped publication, and record the organization-policy transfer blocker.

- 2026-09-29 — [Gate release on fully verified main history](journal/2026-09-29-gate-verified-release.md) — current-main Quality checks all unreleased substantive changes.
- 2026-09-29 — [Preserve tested main release handoff](journal/2026-09-29-preserve-release-handoff.md) — later wiki merges no longer cancel an in-progress main Quality run.
- 2026-09-29 — [Visible PR descriptions and wiki-only quality](journal/2026-09-29-pr-validation-and-wiki-quality.md) — visible PR headings and a lightweight Quality path for wiki-only changes.
- 2026-09-28 — [Issue-linked Git delivery and release after Quality](journal/2026-09-28-git-delivery-standard.md) — standalone Commitlint, BOT_TOKEN, and tested public-package release.

<!-- Reverse-chronological, one line per entry: YYYY-MM-DD — [Title](journal/<file>.md) — hook. -->

- 2026-09-17 — [Add ActionButton alias to Button and Link](journal/2026-09-17-add-actionbutton-alias-to-button.md) — context separates in-page actions from navigating controls without guessing (80 → 80).
- 2026-09-17 — [Add CheckboxControl alias to Checkbox](journal/2026-09-17-add-checkboxcontrol-alias-to-checkbox.md) — a whole labelled checkbox control resolves to Checkbox (80 → 80).
- 2026-09-17 — [Add CheckboxField alias to Checkbox](journal/2026-09-17-add-checkboxfield-alias-to-checkbox.md) — a form-integrated checkbox field resolves to Checkbox (80 → 80).
- 2026-09-17 — [Add DateRangePicker alias to Datepicker](journal/2026-09-17-add-daterangepicker-alias-to-datepicker.md) — a complete range-selection control resolves to the established Datepicker canonical (80 → 80).
- 2026-09-17 — [Add the Gauge chart pattern](journal/2026-09-17-add-gauge-chart-pattern.md) — a bounded semicircular quantitative visualization becomes canonical (80 → 81).
- 2026-09-17 — [Add LogosGrid alias to Logo bar](journal/2026-09-17-add-logosgrid-alias-to-logo-bar.md) — a whole partner-logo collection resolves to the established Logo bar canonical (81 → 81).
- 2026-09-17 — [Add the Pie chart pattern](journal/2026-09-17-add-pie-chart-pattern.md) — a labeled part-to-whole circular visualization becomes canonical (81 → 82).
- 2026-09-17 — [Add RadioControl alias to Radio button](journal/2026-09-17-add-radiocontrol-alias-to-radio-button.md) — a complete radio control resolves to Radio button (82 → 82).
- 2026-09-17 — [Add RadioGroupField alias to Radio button](journal/2026-09-17-add-radiogroupfield-alias-to-radio-button.md) — a mutually exclusive form field resolves to Radio button (82 → 82).
- 2026-09-17 — [Add SelectField alias to Select](journal/2026-09-17-add-selectfield-alias-to-select.md) — a labelled selection field resolves to Select (82 → 82).
- 2026-09-17 — [Add TextAreaField alias to Textarea](journal/2026-09-17-add-textareafield-alias-to-textarea.md) — a labelled multiline field resolves to Textarea (82 → 82).
- 2026-09-07 — [Fix release push hooks](journal/2026-09-07-fix-release-push-hooks.md) — keep semantic-release's generated commit/tag push from recursively running contributor hooks against a transient bumped version.
- 2026-09-07 — [Fix release artifact inspection](journal/2026-09-07-fix-release-artifact-inspection.md) — inspect the tarball without asking npm whether the repository's last published version can be republished.
- 2026-09-07 — [Add Date Picker alias to Datepicker](journal/2026-09-07-add-date-picker-alias-to-datepicker.md) — a complete calendar-based date control now resolves through a consumer-evidenced plain alias (80 → 80).
- 2026-09-07 — [Add Input Field alias to Text input](journal/2026-09-07-add-input-field-alias-to-text-input.md) — a complete labelled single-line field now resolves through a consumer-evidenced plain alias (80 → 80).
- 2026-09-07 — [Add Segmented Radio Group alias to Segmented control](journal/2026-09-07-add-segmented-radio-group-alias-to-segmented-control.md) — a whole mutually exclusive segmented control now resolves through a consumer-evidenced plain alias (80 → 80).
- 2026-09-07 — [Add Toggle Switch alias to Toggle](journal/2026-09-07-add-toggle-switch-alias-to-toggle.md) — a complete binary setting control now resolves through a consumer-evidenced plain alias (80 → 80).
- 2026-08-31 — [Standardize package release workflow](journal/2026-08-31-standardize-package-release.md) — Accessibility Standards release gates, deterministic notes, and the private-source provenance exception.
- 2026-08-31 — [Prepare public npm-only distribution](journal/2026-08-31-public-npm-only-distribution.md) — private source repository, constrained audited tarball, public-safe README, and OIDC trusted publishing.
- 2026-08-30 — [Add deterministic UI Design Brain projections](journal/2026-08-30-deterministic-ui-design-brain-projections.md) — exact private package pins, schema/digest provenance, marker-owned atomic sync, safe legacy adoption, no-network hooks, and a bounded accessibility authority.
- 2026-08-24 — [Make agent wiki guidance deterministic](journal/2026-08-24-deterministic-agent-wiki-guidance.md) — installs the canonical headless route-first contract while preserving catalog-specific graph and authoring rules.
- 2026-08-23 — [Standardize wiki actions and evidence routing](journal/2026-08-23-standardize-wiki-actions-and-evidence-routing.md) — repo-qualified offline PR/issue evidence, safe search/routing, canonical workflows, guarded replay, cached issue refresh, and token-efficient navigation.
- 2026-08-22 — [Standardize quality and graph lifecycle](journal/2026-08-22-standardize-quality-and-graph-lifecycle.md) — staged linting, blocking push/PR gates, one public Commitlint config, and a fail-safe curated graph lifecycle.
- 2026-08-08 — [Hero: promotional banner vs Alert message boundary](journal/2026-08-08-hero-promo-banner-vs-alert.md) — a promotional band with image + headline + CTAs is a Hero even when named "message banner"/"CTA banner"; the Alert case is the dismissible page notification. Bidirectional clarification, no alias (a plain alias would misresolve Alert-style banners).
- 2026-08-08 — [Add the Mega menu pattern](journal/2026-08-08-add-mega-menu-pattern.md) — a full-width, multi-column navigation disclosure panel dropped from a top-level nav item, distinct from the Navigation bar, a Dropdown menu, and a Drawer; promoted on cross-client recurrence (two clients, fingerprint + spec). Aliases Header mega menu, Mega menu panel (79 → 80).
- 2026-08-08 — [Add the Media object pattern](journal/2026-08-08-add-media-object-pattern.md) — a full-width image↔text content band (the OOCSS "media object" at section scale), distinct from the tile-in-grid Card, the page-top Hero, and the media-less Section header; minted on broad intra-project recurrence (four initiatives, each spec-backed). Alias Media block (78 → 79).
- 2026-08-06 — [Add the Logo bar pattern](journal/2026-08-06-add-logo-bar-pattern.md) — a full-width, non-interactive band of partner/customer logos as social proof (often auto-scrolling), distinct from the text **Marquee**; promoted on two independent sources (build pack + approved spec) within one retrospective, with the reciprocal Marquee → Logo bar cross-reference (77 → 78).
- 2026-08-06 — [Add Testimonial alias to Quote](journal/2026-08-06-add-testimonial-alias-to-quote.md) — a project's "Testimonial" label (a first-person quote with portrait + author attribution) registered as a plain Quote alias; the "testimonial block with photo, quote, name, and title" layout Quote's guidance already claims (77 → 77).
- 2026-08-05 — [Add Article hero alias to Masthead](journal/2026-08-05-add-article-hero-alias-to-masthead.md) — a project's "Article hero" label for an editorial article masthead (publish-date badge + title + tags), registered as Masthead's first alias; distinct from Hero by the no-CTA/identify-vs-sell line (77 → 77).
- 2026-08-05 — [Add the Utility bar pattern](journal/2026-08-05-add-utility-bar-pattern.md) — a persistent, fixed-position cluster of global page utilities (scroll-to-top, help/chat) that stays put across scroll; distinct from the in-flow **Button group**/Toolbar; promoted on two independent sources (component registry + approved spec) within one retrospective (76 → 77).
- 2026-08-05 — [Add the Comparison table pattern](journal/2026-08-05-add-comparison-table-pattern.md) — a feature/plan comparison matrix (entities as columns, attributes as rows, boolean cells, mobile column-selector), distinct from the data **Table** and a **Card**; promoted on two independent sources (component registry + approved spec) within one retrospective (75 → 76).
- 2026-08-05 — [Add the Search overlay pattern](journal/2026-08-05-add-search-overlay-pattern.md) — a full-screen search surface (input + quick links + recent/suggestions) with an open/closed × idle/active state machine, distinct from Search input, Modal, and Combobox; promoted on two independent sources (build pack + approved spec) within one retrospective (74 → 75).
- 2026-08-03 — [Add the In-page navigation pattern](journal/2026-08-03-add-in-page-navigation-pattern.md) — a sticky "on this page" section-nav bar with scroll-spy, promoted on two independent sources (build pack + approved spec) within one retrospective (73 → 74).
- 2026-08-03 — [Add Segmented toggle alias to Segmented control](journal/2026-08-03-add-segmented-toggle-alias-to-segmented-control.md) — a project's "segmented toggle" label, resolved to Segmented control via a consumer-evidenced plain alias (74 → 74).
- 2026-07-31 — [Add FAQ block alias to Accordion](journal/2026-07-31-add-faq-block-alias-to-accordion.md) — a project's FAQ module (faq-block), resolved to Accordion via a consumer-evidenced alias (73 → 73).
- 2026-07-31 — [Add Hero banner alias to Hero](journal/2026-07-31-add-hero-banner-alias-to-hero.md) — a project's top-of-page slide hero, resolved to Hero via a plain alias (73 → 73).
- 2026-07-31 — [Add Section intro alias to Section header](journal/2026-07-31-add-section-intro-alias-to-section-header.md) — a project's most-composed section-intro primitive, resolved to Section header (73 → 73).
- 2026-07-31 — [Add Range field alias to Slider](journal/2026-07-31-add-range-field-alias-to-slider.md) — a project's labelled range control, resolved to Slider via a consumer-evidenced alias (73 → 73).
- 2026-07-31 — [Add Generic card alias to Card](journal/2026-07-31-add-generic-card-alias-to-card.md) — a project's base content card ("generic card"), resolved to Card via a consumer-evidenced alias (73 → 73).
- 2026-07-30 — [Add the Section header pattern](journal/2026-07-30-add-section-header-pattern.md) — an interior-page section intro (eyebrow + heading + description), promoted on recurrence across two project retrospectives (72 → 73).
- 2026-07-30 — [Add the Rich text pattern](journal/2026-07-30-add-rich-text-pattern.md) — a read-only renderer of already-authored content (distinct from the Rich text editor), promoted on recurrence across two project retrospectives (71 → 72).
- 2026-07-30 — [Add the Stat pattern](journal/2026-07-30-add-stat-pattern.md) — a standalone value-plus-label figure, promoted on recurrence across two project retrospectives (70 → 71).
- 2026-07-23 — [Fix stale Stepper canonical row in the context-scoped aliases table](journal/2026-07-23-fix-stale-stepper-canonical-row.md) — reworded index.md's Stepper (the canonical) context from "multi-step form / wizard control" to the numeric +/- quantity control.
- 2026-07-23 — [Close consumer catalog gaps: eyebrow, filter, marquee, masthead, wizard](journal/2026-07-23-close-consumer-catalog-gaps.md) — added five patterns (65 → 70) plus cross-refs so the highest-frequency BA labels stop falling through to "novel".
- 2026-07-23 — [Knowledge graph + context wiki subsystem](journal/2026-07-23-knowledge-graph-wiki-subsystem.md) — ported the in-memory relationship model and context wiki (executed plans / PRs / issues; no Slack) from ai-orchestration.

## Plans

- [Plan audit table](plans/INDEX.md) — every plan executed for this repo, with implementation status and evidence.
