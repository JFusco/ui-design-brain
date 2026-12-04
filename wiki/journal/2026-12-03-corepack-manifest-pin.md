---
date: 2026-12-03
topics: [packaging-and-distribution]
plan: plans/2026-12-04-provision-the-ui-design-brain-manifest-pin-in-ci.md
pr: https://github.com/jfusco/ui-design-brain/pull/178
issue: https://github.com/JFusco/ui-design-brain/issues/177
issues: ["https://github.com/jfusco/ui-design-brain/issues/177"]
---
# Provision the manifest's pnpm pin in GitHub Actions

Quality, Release and wiki workflows provision the manifest's exact pnpm version using Corepack. The previous fallback installed an older version before subsequent commands selected the manifest pin. [Workflow issue](https://github.com/JFusco/ui-design-brain/issues/177)
