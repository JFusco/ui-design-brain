#!/usr/bin/env node
"use strict";

// Pre-commit reminder for the context wiki. Warns (never blocks) when a
// repo-matching plan under ~/.claude/plans looks executed but isn't archived.
// Merge sync writes the journal for every substantive merged PR, so a
// commit without a journal entry is not a warning. Exits 0 always;
// fails open on any error. Skipped under $CI so it can't wedge the release or
// uidb-sync bot commits.

const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const REPO_ROOT = path.resolve(__dirname, "..", "..");

// A repo-matching local plan modified in the last 6h that is not yet archived in
// wiki/plans/INDEX.md, if any — the nudge to run archive-plan.cjs.
// Impure by default (real home dir, real clock, real fs), but every dependency is
// injectable so the decision is unit-testable offline.
function unarchivedPlanHint({
  plansDir = path.join(os.homedir(), ".claude", "plans"),
  indexPath = path.join(REPO_ROOT, "wiki", "plans", "INDEX.md"),
  now = Date.now(),
  fsImpl = fs,
} = {}) {
  try {
    if (!fsImpl.existsSync(plansDir)) return null;
    const index = fsImpl.existsSync(indexPath) ? fsImpl.readFileSync(indexPath, "utf8") : "";
    const cutoff = now - 6 * 60 * 60 * 1000;
    for (const name of fsImpl.readdirSync(plansDir)) {
      if (!name.endsWith(".md")) continue;
      const p = path.join(plansDir, name);
      const st = fsImpl.statSync(p);
      if (st.mtimeMs < cutoff) continue;
      const text = fsImpl.readFileSync(p, "utf8");
      if (!/ui-design-brain/.test(text)) continue;
      const h1 = (text.match(/^#\s+(.+)$/m) || [])[1] || name;
      if (index && index.includes(h1.slice(0, 30))) continue; // already archived
      return { path: p, title: h1 };
    }
  } catch {
    /* fail open */
  }
  return null;
}

// Pure: given an optional plan hint, return the warning lines.
function buildWarnings({ planHint }) {
  const notes = [];
  if (planHint) {
    notes.push(
      "wiki: a recent plan looks executed but isn't archived: " + planHint.title,
      "  node scripts/wiki/archive-plan.cjs " + planHint.path + " --status implemented"
    );
  }
  return notes;
}

function main() {
  if (process.env.CI) return 0;
  const notes = buildWarnings({ planHint: unarchivedPlanHint() });
  if (notes.length) {
    const rule = "=".repeat(64);
    console.warn(`\n${rule}\n  !!  WIKI REMINDER — action likely needed before you commit\n${rule}\n${notes.join("\n")}\n${rule}\n`);
  }
  return 0;
}

if (require.main === module) process.exit(main());

module.exports = { main, buildWarnings, unarchivedPlanHint };
