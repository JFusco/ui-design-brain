#!/usr/bin/env node
"use strict";

// Build the catalog and wiki relationship model in memory for agent navigation.
//
// Nodes  = knowledge units, one per file: the skill entry point, its index + manifest,
//          each UI pattern, root docs, and the context-wiki pages.
// Edges  = relationships already latent in the content:
//   catalogs   the patterns-manifest -> each pattern file it lists (the catalog spine)
//   see-also   a pattern -> another pattern it names in an inline-code "(see `x.md`)" ref
//   references SKILL.md / index.md -> the manifest, index, or pattern files they cite
//   links-to   relative markdown link between two node files (count = weight)
//   topic      a wiki page -> topics/<slug>.md (from frontmatter `topics:`)
//   plan       a wiki journal entry -> its archived plan (from frontmatter `plan:`)
//   covers     a wiki topic -> the runtime surfaces declared in its `covers:` metadata
//
// Everything is derived deterministically from the files — no guessing, no LLM.
// The in-memory graph is deterministic.
// Reuses the flat-frontmatter reader from scripts/wiki/lib/frontmatter.cjs.

const fs = require("fs");
const path = require("path");
const frontmatter = require("../wiki/lib/frontmatter.cjs");
const { extractGithubRefs, withoutFencedCode } = require("../wiki/lib/github.cjs");

const REPO_ROOT = path.resolve(__dirname, "..", "..");

// The catalog skill and its machine-readable backbone.
const SKILL_ROOT = "skills/ui-design-brain";
const MANIFEST_ID = `${SKILL_ROOT}/patterns-manifest.json`;
const PATTERNS_PREFIX = `${SKILL_ROOT}/patterns/`;

// Retired summary paths are excluded as graph nodes; strict validation reports authored links to them.
const CONNECTIONS_INDEX_ID = "wiki/connections.md";
const CONNECTIONS_DIR_ID = "wiki/connections";
const INVALID_PLAN_PREFIX = "wiki/plans/.invalid/";
const isConnectionsView = (id) => id === CONNECTIONS_INDEX_ID || id.startsWith(`${CONNECTIONS_DIR_ID}/`);

// Root docs promoted to their own node type. CHANGELOG.md is intentionally excluded —
// semantic-release rewrites it every release, which would churn the graph for no signal.
const ROOT_DOCS = new Set(["AGENTS.md", "README.md", "CONTRIBUTING.md", "CLAUDE.md"]);

const LINK_RE = /\[[^\]]*\]\(([^)]+)\)/g;
const H1_RE = /^#\s+(.+?)\s*$/;
// Inline-code file references — `drawer.md`, `index.md`, `patterns-manifest.json`,
// `patterns/modal.md`. Excludes `<` / `>` so the template placeholder `patterns/<slug>.md`
// never matches. This is how the pattern catalog cross-references itself (no markdown links).
const BACKTICK_FILE_RE = /`([A-Za-z0-9._/-]+\.(?:md|json))`/g;
// NUL joins the (source, target) halves of an internal edge key so a node id that ever
// contained a space could never mis-split it (matches routing.cjs's edgeKey separator).
const EDGE_KEY_SEP = String.fromCharCode(0);

const toPosix = (p) => p.split(path.sep).join("/");
// build() accepts a root override for check-only fixtures and callers. Helpers must use
// that root too; closing over REPO_ROOT produces host-relative ids for an alternate tree.
const relTo = (repoRoot, abs) => toPosix(path.relative(repoRoot, abs));

// Same skip rules as link resolution: external, anchors, template vars, placeholders.
function isSkippable(target) {
  return (
    target === "" ||
    target.startsWith("#") ||
    /^(https?:|mailto:)/.test(target) ||
    target.includes("${") ||
    target.includes("<") ||
    target.includes("...") ||
    target.startsWith("/")
  );
}

// Recursively collect files under `target` (a dir or file), excluding node_modules,
// dotfiles, and the authoring-only _meta/ templates (never runtime content).
function walk(target, exts) {
  let stat;
  try {
    stat = fs.statSync(target);
  } catch {
    return [];
  }
  if (stat.isFile()) return exts.some((e) => target.endsWith(e)) ? [target] : [];
  const out = [];
  for (const entry of fs.readdirSync(target, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name === "_meta" || entry.name.startsWith(".")) continue;
    const p = path.join(target, entry.name);
    if (entry.isDirectory()) out.push(...walk(p, exts));
    else if (entry.isFile() && exts.some((e) => p.endsWith(e))) out.push(p);
  }
  return out;
}

// Map a repo-relative posix path to a node type, or null to skip it.
function typeOf(r) {
  if (ROOT_DOCS.has(r)) return "root-doc";
  if (r === MANIFEST_ID) return "manifest";

  if (r.startsWith(`${SKILL_ROOT}/`)) {
    if (r === `${SKILL_ROOT}/SKILL.md`) return "skill";
    if (r === `${SKILL_ROOT}/index.md`) return "skill-index";
    if (r.startsWith(PATTERNS_PREFIX) && r.endsWith(".md")) return "ui-pattern";
    return null;
  }

  if (r.startsWith("wiki/")) {
    if (!r.endsWith(".md")) return null;
    const base = path.basename(r);
    if (base === "INDEX.md" || base === "MECHANICS.md") return "wiki-index";
    if (r.startsWith("wiki/journal/")) return "wiki-journal";
    if (r.startsWith("wiki/topics/")) return "wiki-topic";
    if (r.startsWith("wiki/plans/")) return "wiki-plan"; // plans/INDEX.md is caught by the base check above
    return "wiki-index";
  }
  return null;
}

// Canonical pattern name + aliases come from the manifest, not the file: pattern files
// use H2 headings and carry no frontmatter, so aliases and the display label would
// otherwise be lost. Flattens object-form aliases ({ name, context }) to their name.
function loadManifest(abs, repoRoot = REPO_ROOT) {
  const bySlug = new Map();
  let raw;
  try {
    raw = fs.readFileSync(abs, "utf8");
  } catch {
    throw new Error(`required catalog manifest is missing: ${relTo(repoRoot, abs)}`);
  }
  let entries;
  try {
    entries = JSON.parse(raw);
  } catch (error) {
    throw new Error(`required catalog manifest is malformed: ${relTo(repoRoot, abs)} (${error.message})`, { cause: error });
  }
  if (!Array.isArray(entries)) throw new Error(`required catalog manifest must be an array: ${relTo(repoRoot, abs)}`);
  for (const e of entries) {
    if (!e || !e.slug) continue;
    const aliases = (e.aliases || []).map((a) => (typeof a === "string" ? a : a && a.name)).filter(Boolean);
    bySlug.set(e.slug, { name: e.name || e.slug, aliases, file: e.file || `patterns/${e.slug}.md` });
  }
  return bySlug;
}

function extractLabel(id, type, text, patternName) {
  if (type === "skill") {
    const name = frontmatter.readField(text, "name");
    if (name) return name;
  }
  if (type === "ui-pattern" && patternName) return patternName;
  if (type === "manifest") return "Patterns manifest";
  for (const line of text.split(/\r?\n/)) {
    const m = line.match(H1_RE);
    if (m) return m[1].replace(/`/g, "");
  }
  return path.basename(id);
}

// Extract resolvable relative markdown-link targets (repo-relative posix), skipping
// fenced code blocks and non-local targets.
function extractLinks(absFile, text, repoRoot = REPO_ROOT) {
  const targets = [];
  for (const line of withoutFencedCode(text).split(/\r?\n/)) {
    LINK_RE.lastIndex = 0;
    let m;
    while ((m = LINK_RE.exec(line)) !== null) {
      const full = m[1].trim();
      const raw = full.split("#")[0].split(" ")[0];
      if (isSkippable(raw)) continue;
      const resolvedAbs = path.resolve(path.dirname(absFile), raw);
      targets.push({ target: relTo(repoRoot, resolvedAbs), anchor: full.includes("#") ? full.split("#")[1] : null });
    }
  }
  return targets;
}

// Extract inline-code file references (`x.md`, `patterns/x.md`, `patterns-manifest.json`),
// skipping fenced code blocks so example snippets don't create phantom edges.
function extractBacktickFiles(text) {
  const out = [];
  for (const line of withoutFencedCode(text).split(/\r?\n/)) {
    BACKTICK_FILE_RE.lastIndex = 0;
    let m;
    while ((m = BACKTICK_FILE_RE.exec(line)) !== null) out.push(m[1]);
  }
  return out;
}

// Strict validation uses the shared Markdown parser and retains this project's split-summary paths.
function retiredConnectionTargets(id, body, nodes, repoRoot) {
  const { retiredLinkCandidates } = require("../wiki/lib/retired-links.cjs");
  const parsed = frontmatter.split(body);
  const archivedPlan = id.startsWith("wiki/plans/") && id !== "wiki/plans/INDEX.md";
  const candidates = retiredLinkCandidates({ raw: parsed.fmLines.join("\n"), body: parsed.bodyLines.join("\n"), archivedPlan });
  const targets = new Set();
  const record = href => {
    const clean = href.split("#")[0].split("?")[0];
    if (!clean || /^(?:[a-z][a-z0-9+.-]*:|#)/i.test(href)) return;
    let decoded;
    try { decoded = decodeURIComponent(clean); } catch { return; }
    let target = path.posix.normalize(decoded.startsWith("/") ? decoded.slice(1) : path.posix.join(path.posix.dirname(id), decoded));
    if (!path.posix.extname(target)) target += ".md";
    if (isConnectionsView(target)) {
      targets.add(target);
      return;
    }
    const retired = target.toLowerCase();
    if (!isConnectionsView(retired)) return;
    const original = fs.statSync(path.join(repoRoot, retired), { bigint: true, throwIfNoEntry: false });
    const resolved = fs.statSync(path.join(repoRoot, target), { bigint: true, throwIfNoEntry: false });
    if (original && resolved && original.dev === resolved.dev && original.ino === resolved.ino) targets.add(retired);
  };
  for (const href of candidates.markdown) if (!href.startsWith("//")) record(href);
  const referencedNote = [...nodes.keys()].filter(key => key.startsWith("wiki/") && path.posix.basename(key).toLowerCase() === "connections.md");
  for (const href of candidates.obsidian) {
    const note = href.split("#", 1)[0].trim();
    if (/^connections(?:\.md)?$/i.test(note)) {
      const sibling = referencedNote.some(key => path.posix.dirname(key) === path.posix.dirname(id));
      if (!sibling && (fs.existsSync(path.join(repoRoot, CONNECTIONS_INDEX_ID)) || !referencedNote.length)) targets.add(CONNECTIONS_INDEX_ID);
      continue;
    }
    record(href);
    if (!/^(?:\.{1,2}\/|[a-z][a-z0-9+.-]*:|#)/i.test(href)) {
      record("/" + href.replace(/^\/+/, ""));
      record("/wiki/" + href.replace(/^\/+/, ""));
    }
  }
  return targets;
}

function build({ repoRoot = REPO_ROOT, rejectRetiredConnectionsLinks = false } = {}) {
  const manifestAbs = path.join(repoRoot, MANIFEST_ID);
  const bySlug = loadManifest(manifestAbs, repoRoot);

  const roots = [
    path.join(repoRoot, "skills"),
    path.join(repoRoot, "wiki"),
    ...[...ROOT_DOCS].map((d) => path.join(repoRoot, d)),
  ];
  const mdFiles = roots.flatMap((rt) => walk(rt, [".md"]));
  const absFiles = [...new Set([...mdFiles, manifestAbs])];

  const nodes = new Map(); // id -> node
  const fileText = new Map(); // id -> raw text

  for (const abs of absFiles) {
    const id = relTo(repoRoot, abs);
    if (isConnectionsView(id)) continue; // retired summary paths are never graph nodes
    const type = typeOf(id);
    if (!type) continue;
    let text;
    try {
      text = fs.readFileSync(abs, "utf8");
    } catch {
      continue;
    }
    fileText.set(id, text);
    const isMd = id.endsWith(".md");
    const slug = type === "ui-pattern" ? path.basename(id, ".md") : null;
    const entry = slug ? bySlug.get(slug) : null;
    const githubRefs = isMd ? extractGithubRefs(text) : [];
    nodes.set(id, {
      id,
      label: extractLabel(id, type, text, entry?.name),
      type,
      dir: toPosix(path.dirname(id)),
      topics: isMd ? frontmatter.readList(text, "topics") : [],
      aliases: type === "ui-pattern" ? entry?.aliases || [] : isMd ? frontmatter.readList(text, "aliases") : [],
      prs: githubRefs.filter((ref) => ref.kind === "pull-request").map((ref) => String(ref.number)),
      issues: githubRefs.filter((ref) => ref.kind === "issue").map((ref) => String(ref.number)),
      githubRefs,
      bytes: Buffer.byteLength(text, "utf8"),
      degree: 0,
    });
  }

  const edges = [];

  // 1. catalogs — the manifest -> each pattern file it lists. Emitted for every manifest
  //    entry regardless of whether the target resolves: a missing/renamed pattern file
  //    becomes a dangling edge and the integrity gate fails loudly. This is the catalog validator.
  for (const [, entry] of bySlug) {
    edges.push({ source: MANIFEST_ID, target: `${SKILL_ROOT}/${entry.file}`, type: "catalogs" });
  }

  // 2. see-also — a pattern -> another pattern it names in an inline-code reference.
  const seeAlso = new Map(); // `${src} ${tgt}` -> count
  for (const [id, text] of fileText) {
    if (nodes.get(id)?.type !== "ui-pattern") continue;
    for (const file of extractBacktickFiles(text)) {
      const target = file.includes("/") ? `${SKILL_ROOT}/${file}` : `${PATTERNS_PREFIX}${file}`;
      if (target === id || nodes.get(target)?.type !== "ui-pattern") continue;
      const key = `${id}${EDGE_KEY_SEP}${target}`;
      seeAlso.set(key, (seeAlso.get(key) || 0) + 1);
    }
  }
  for (const [key, count] of seeAlso) {
    const [source, target] = key.split(EDGE_KEY_SEP);
    edges.push({ source, target, type: "see-also", count });
  }

  // 3. references — SKILL.md / index.md -> the manifest, index, or pattern files they cite.
  const referenced = new Set(); // `${src} ${tgt}`
  for (const [id, text] of fileText) {
    const t = nodes.get(id)?.type;
    if (t !== "skill" && t !== "skill-index") continue;
    for (const file of extractBacktickFiles(text)) {
      let target;
      if (file === "patterns-manifest.json") target = MANIFEST_ID;
      else if (file === "index.md") target = `${SKILL_ROOT}/index.md`;
      else if (file.startsWith("patterns/")) target = `${SKILL_ROOT}/${file}`;
      else if (!file.includes("/") && file.endsWith(".md")) target = `${PATTERNS_PREFIX}${file}`;
      else continue;
      if (target === id || !nodes.has(target)) continue;
      const key = `${id}${EDGE_KEY_SEP}${target}`;
      if (referenced.has(key)) continue;
      referenced.add(key);
      edges.push({ source: id, target, type: "references" });
    }
  }

  // 4. links-to — relative markdown links between two known node files (root docs + wiki).
  const linkCounts = new Map(); // `${src} ${tgt}` -> {count, anchors:Set}
  for (const [id, text] of fileText) {
    if (!id.endsWith(".md")) continue;
    if (rejectRetiredConnectionsLinks) {
      for (const target of retiredConnectionTargets(id, text, nodes, repoRoot)) {
        edges.push({ source: id, target, type: "links-to" });
      }
    }
    for (const { target, anchor } of extractLinks(path.join(repoRoot, id), text, repoRoot)) {
      if (target === id || !nodes.has(target)) continue;
      const key = `${id}${EDGE_KEY_SEP}${target}`;
      let entry = linkCounts.get(key);
      if (!entry) {
        entry = { count: 0, anchors: new Set() };
        linkCounts.set(key, entry);
      }
      entry.count += 1;
      if (anchor) entry.anchors.add(anchor);
    }
  }
  for (const [key, { count, anchors }] of linkCounts) {
    const [source, target] = key.split(EDGE_KEY_SEP);
    edges.push({ source, target, type: "links-to", count, anchors: [...anchors] });
  }

  // 5. topic / 6. plan / 7. covers — wiki frontmatter relations. topics/covers are
  //    list-valued, so dedup identical (type, source, target) the way the passes above do.
  const wikiSeen = new Set();
  const pushWiki = (source, target, type) => {
    const key = `${type}${EDGE_KEY_SEP}${source}${EDGE_KEY_SEP}${target}`;
    if (wikiSeen.has(key)) return;
    wikiSeen.add(key);
    edges.push({ source, target, type });
  };
  for (const [id, text] of fileText) {
    if (!id.startsWith("wiki/")) continue;
    for (const slug of frontmatter.readList(text, "topics")) {
      const target = `wiki/topics/${slug}.md`;
      if (target !== id) pushWiki(id, target, "topic");
    }
    const planField = frontmatter.readField(text, "plan");
    // `none` and `pending` are the documented sentinels — `pending` is what the merge
    // automation fills in, and treating either as a path would dangle the build forever.
    if (planField && planField !== "none" && planField !== "pending") {
      // Journal `plan:` is written wiki-relative (plans/...) or repo-relative (wiki/plans/...).
      const raw = planField.startsWith("wiki/") ? planField : `wiki/${planField.replace(/^\.?\//, "")}`;
      const candidate = path.posix.normalize(raw);
      const validPlanPath =
        !path.posix.isAbsolute(planField) &&
        !planField.split("/").includes("..") &&
        candidate !== id &&
        candidate.startsWith("wiki/plans/") &&
        candidate !== "wiki/plans/";
      if (validPlanPath) {
        pushWiki(id, candidate, "plan");
      } else {
        // Invalid declarations must reach the same dangling-edge gate as missing plans.
        // The reserved hidden namespace is never indexed, and encoding the raw value
        // prevents traversal or absolute input from escaping it in the graph itself.
        pushWiki(id, `${INVALID_PLAN_PREFIX}${encodeURIComponent(planField)}`, "plan");
      }
    }
    if (nodes.get(id)?.type === "wiki-topic") {
      for (const target of frontmatter.readList(text, "covers")) {
        // Preserve unresolved targets so the integrity gate can fail loudly instead of
        // silently dropping a stale topic-to-runtime declaration.
        pushWiki(id, target, "covers");
      }
    }
  }

  // Degree.
  for (const e of edges) {
    if (nodes.has(e.source)) nodes.get(e.source).degree += 1;
    if (nodes.has(e.target)) nodes.get(e.target).degree += 1;
  }

  const nodeList = [...nodes.values()].sort((a, b) => a.id.localeCompare(b.id));
  const edgeList = edges.sort(
    (a, b) => a.type.localeCompare(b.type) || a.source.localeCompare(b.source) || a.target.localeCompare(b.target),
  );

  const byType = {};
  for (const n of nodeList) byType[n.type] = (byType[n.type] || 0) + 1;
  const byEdge = {};
  for (const e of edgeList) byEdge[e.type] = (byEdge[e.type] || 0) + 1;

  return {
    counts: { nodes: nodeList.length, edges: edgeList.length, byType, byEdgeType: byEdge },
    nodes: nodeList,
    edges: edgeList,
  };
}

// Shared integrity predicate. The builder and the check-only evaluator must assert the
// same rule instead of maintaining subtly different endpoint filters.
function danglingEdges(graph) {
  const ids = new Set(graph.nodes.map((n) => n.id));
  return graph.edges.filter((e) => !ids.has(e.source) || !ids.has(e.target));
}

// Stable serialization for the in-memory determinism check.
function render(graph) {
  return JSON.stringify(graph, null, 2) + "\n";
}

module.exports = {
  build,
  render,
  danglingEdges,
  typeOf,
  extractLinks,
  extractBacktickFiles,
  extractLabel,
  REPO_ROOT,
  CONNECTIONS_INDEX_ID,
  CONNECTIONS_DIR_ID,
};
