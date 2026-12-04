---
status: implemented
executed: 2026-12-04
date: 2026-12-04
evidence:
  - "jfusco/ui-design-brain PR #178 https://github.com/jfusco/ui-design-brain/pull/178 (merged 2026-12-04)"
source_tool: file
source: "../ui-corepack-plan.md"
topics: [packaging-and-distribution]
---
# Provision the UI Design Brain manifest pin in CI

1. Replace fixed Corepack fallback pins in the remaining workflows with corepack install.
2. Verify that the workflows retain their existing build, wiki and release gates.
