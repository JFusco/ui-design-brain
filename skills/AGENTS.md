# Pattern authoring

Start with the [root agreement](../AGENTS.md) for authority, the catalog
checklist, delivery and release rules. Keep maintainer guidance here, outside
`ui-design-brain/`. Only the product skill is packaged and projected.

- Use `_meta/_pattern-template.md` and `_meta/_sections.md` when authoring.
  Keep templates and review notes out of the published pattern set.
- Match the manifest name, slug and file to a single pattern. Check the
  index and ordered aliases against the same entry. Keep the source of a
  product recommendation and the conditions that limit it clear.
- Preserve context on object aliases. For example, CTA can mean Button for
  an in-page action. Do not infer Button from a navigation label alone.
  Check the context table as well as the pattern's aliases.
- Keep accessibility references informative. Consult the accessibility
  contracts for requirements and bindings. A pattern example cannot replace
  that evidence or decide applicability.
- Use the [catalog checklist](../AGENTS.md#catalog-integrity-manifest-is-the-source-of-truth)
  for identity changes. Regenerate with `pnpm catalog:build` after a catalog
  change. Run `pnpm catalog:check` and `pnpm graph:check` from the root.
  Test projection and an orphan or missing file before approving a change.
