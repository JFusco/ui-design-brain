---
status: implemented
executed: 2026-12-14
date: 2026-12-14
evidence:
  - "scripts/release/coordinate.cjs"
source_tool: codex
source: "../ui-release-consistency.md"
topics: [packaging-and-distribution]
---
# Coordinate npm releases with automated merges

1. Serialize publication from Quality with automatic wiki merges.
2. Keep the tested SHA and verify all wiki-only descendants before semantic-release.
3. Check the prior release and signed package before dispatch.
4. Exercise content drift and partial failures in isolation. Observe the next qualifying release separately.
