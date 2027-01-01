---
aliases: [AGENTS.md, agent guide, contributing, agent-facing docs]
covers: [AGENTS.md, CONTRIBUTING.md]
---
# Agent guidance — Design History

How the repo's agent-facing guidance (`AGENTS.md`, `CONTRIBUTING.md`) is structured.

## Current state

- `AGENTS.md` is the canonical agent guide; `CLAUDE.md` is a thin `@AGENTS.md` import shim.
- `CONTRIBUTING.md` records the authoring references and the maintainer workflow.

## Decisions

- 2027-01-01 — Route catalog maintenance to `skills/AGENTS.md` so local rules stay outside the published skill. [Journal](../journal/2027-01-01-pattern-authoring.md)

- 2026-06-13 — Aligned `AGENTS.md` with the AGENTS.md best-practices spec and recorded the references in `CONTRIBUTING.md` ([plan](../plans/2026-06-13-align-agents-md-with-agents-md-best-practices.md)).
