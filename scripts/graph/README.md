# Catalog and wiki navigation

Agent navigation derives a deterministic relationship model directly from the catalog manifest, authored patterns, root documentation and wiki Markdown.

## Commands

```sh
pnpm graph:navigate --intent why --query "component catalog"
pnpm graph:navigate --intent wiring --from <node-id> --to <node-id>
pnpm graph:check
```

The navigator uses `scripts/wiki/navigate.cjs` and the weighted policy in `routing-policy.json`. Routes report exact files, relationship evidence and byte counts. Use repository-qualified GitHub references and exact file IDs. Read the returned itinerary in order.

## Relationships

The model includes catalog membership, pattern cross-references, skill references, relative Markdown links, wiki topics, archived plans and covered catalog surfaces. Every edge is grounded in authored files or the manifest. Integrity checks reject unresolved required relationships and invalid routing policy.

The former browser viewer and generated connection summaries are retired. Open the context wiki in Obsidian to browse authored pages. Use the navigator for the catalog-to-wiki relationships that include manifest metadata and inline-code references.
