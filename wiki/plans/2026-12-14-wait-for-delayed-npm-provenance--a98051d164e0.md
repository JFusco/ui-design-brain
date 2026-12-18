---
status: implemented
executed: 2026-12-14
date: 2026-12-14
evidence:
  - "scripts/release/wait-for-attestation.cjs"
  - "jfusco/ui-design-brain PR #201 https://github.com/jfusco/ui-design-brain/pull/201 (merged 2026-12-15)"
source_tool: codex
source: "../provenance-3.md"
topics: [packaging-and-distribution]
---
# Wait for delayed npm provenance

1. Treat an HTTP 404 on the exact attestation endpoint as pending evidence during post-publication verification.
2. Bound reads to ten minutes, sleep with capped backoff and keep the original package, digest, source revision and run identity.
3. Preserve a visible timeout with the observed commit. Never republish automatically or notify before verification.
4. Exercise late and missing responses with injected clocks and isolated readers and verify the normal hosted release.
