"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const vm = require("node:vm");
const { spawnSync } = require("node:child_process");

const { extractClosingIssues, extractGithubRefs, parseGithubQuery } = require("../wiki/lib/github.cjs");
const { normalizeContext, run: reconcileMerge } = require("../wiki/on-merge-sync.cjs");
const { refresh } = require("../wiki/refresh-issue-state.cjs");
const { build } = require("../graph/build-graph.cjs");
const { isGraphInput, normalize } = require("../graph/pre-commit.cjs");
const { formatRoute, policyProblems, route } = require("../graph/routing.cjs");

const ROOT = path.resolve(__dirname, "..", "..");
const read = (relative) => fs.readFileSync(path.join(ROOT, relative), "utf8");

test("GitHub citations are canonical, repo-qualified, deduplicated, and outside code fences", () => {
  const refs = extractGithubRefs([
    "[PR](https://github.com/Verndale/UI-Design-Brain/pull/43)",
    "https://www.github.com/verndale/ui-design-brain/pull/43",
    "[issue](http://github.com/other/repo/issues/12)",
    "https://example.test/github.com/hostile/repo/issues/13",
    "https://evil.example/https://github.com/hostile/repo/issues/14",
    "```",
    "https://github.com/ignored/repo/pull/99",
    "```",
    "~~~md",
    "https://github.com/ignored/repo/issues/98",
    "~~~",
    "````md",
    "```js",
    "https://github.com/ignored/repo/issues/97",
    "```",
    "https://github.com/ignored/repo/issues/96",
    "````",
  ].join("\n"));
  assert.deepEqual(refs, [
    { kind: "pull-request", repository: "verndale/ui-design-brain", number: 43, url: "https://github.com/verndale/ui-design-brain/pull/43" },
    { kind: "issue", repository: "other/repo", number: 12, url: "https://github.com/other/repo/issues/12" },
  ]);
});

test("evidence queries require a repository and closing clauses retain every issue", () => {
  assert.equal(parseGithubQuery("#43"), null);
  assert.equal(parseGithubQuery("verndale/ui-design-brain PR #43").url, "https://github.com/verndale/ui-design-brain/pull/43");
  assert.equal(parseGithubQuery("https://github.com/verndale/ui-design-brain/pull/43?diff=split#discussion_r1").url, "https://github.com/verndale/ui-design-brain/pull/43");
  assert.deepEqual(parseGithubQuery("verndale/ui-design-brain#43"), {
    kind: null,
    repository: "verndale/ui-design-brain",
    number: 43,
    url: null,
  });
  assert.deepEqual(extractClosingIssues(
    "Closes #9, #10, and other/repo#11. Fixes #13 & #14. Related #99.\n~~~md\nFixes hidden/repo#98.\n~~~\nResolved https://github.com/third/repo/issues/12.",
    "verndale/ui-design-brain",
  ).map((ref) => ref.url), [
    "https://github.com/verndale/ui-design-brain/issues/9",
    "https://github.com/verndale/ui-design-brain/issues/10",
    "https://github.com/other/repo/issues/11",
    "https://github.com/verndale/ui-design-brain/issues/13",
    "https://github.com/verndale/ui-design-brain/issues/14",
    "https://github.com/third/repo/issues/12",
  ]);
});

test("merged-PR context normalizes portable aliases without a durable snapshot", () => {
  assert.deepEqual(normalizeContext({
    number: "5",
    title: "Change",
    url: "https://github.com/verndale/ui-design-brain/pull/5",
    merged_at: "2026-08-23T10:00:00Z",
    files: ["a.md"],
    commits: [{ sha: "abc", message: "feat: change\nbody" }],
  }), {
    schemaVersion: 1,
    repository: "verndale/ui-design-brain",
    number: 5,
    title: "Change",
    body: "",
    url: "https://github.com/verndale/ui-design-brain/pull/5",
    mergedAt: "2026-08-23T10:00:00Z",
    changedPaths: ["a.md"],
    commits: [{ hash: "abc", subject: "feat: change" }],
  });
  assert.throws(() => normalizeContext({
    repository: "verndale/ui-design-brain",
    number: 5,
    url: "https://github.com/verndale/ui-design-brain/pull/6",
  }), /must agree/);
  assert.throws(() => normalizeContext({
    repository: "verndale/ui-design-brain",
    number: 5,
    url: "https://github.com/verndale/ui-design-brain/pull/5",
    changedPaths: ["wiki/journal/../../outside.md"],
  }), /safe repo-relative paths/);
  assert.throws(() => normalizeContext({
    repository: "verndale/ui-design-brain",
    number: 5,
    url: "https://github.com/verndale/ui-design-brain/pull/5",
    changedPaths: "wiki/journal/change.md",
  }), /safe repo-relative paths/);
  assert.throws(() => normalizeContext({
    repository: "verndale/ui-design-brain",
    number: 5,
    url: "https://github.com/verndale/ui-design-brain/pull/5",
    title: 5,
  }), /title must be a string/);
  assert.throws(() => normalizeContext({
    repository: "verndale/ui-design-brain",
    number: 5,
    url: "https://github.com/verndale/ui-design-brain/pull/5",
    body: ["Fixes #5"],
  }), /body must be a string/);
  assert.throws(() => normalizeContext({
    repository: "verndale/ui-design-brain",
    number: 5,
    url: "https://github.com/verndale/ui-design-brain/pull/5",
    merged_at: 1_777_777_777,
  }), /mergedAt must be a string/);
  assert.throws(() => normalizeContext({
    repository: "verndale/ui-design-brain",
    number: 5,
    url: "https://github.com/verndale/ui-design-brain/pull/5",
    merged_at: "2026-02-31T00:00:00Z",
  }), /parseable ISO date/);
  assert.throws(() => normalizeContext({
    repository: "verndale/ui-design-brain",
    number: 5,
    url: "https://github.com/verndale/ui-design-brain/pull/5",
    merged_at: "2026",
  }), /parseable ISO date/);
  assert.throws(() => normalizeContext({
    repository: "verndale/ui-design-brain",
    number: 5,
    url: "https://github.com/verndale/ui-design-brain/pull/5",
    commits: [{ hash: "", subject: "missing hash" }],
  }), /string hash and subject/);
  assert.throws(() => normalizeContext({
    repository: "verndale/ui-design-brain",
    number: 5,
    url: "https://github.com/verndale/ui-design-brain/pull/5",
    commits: [{ hash: 123, subject: "change" }],
  }), /string hash and subject/);
});

test("a lockfile merge preserves unrelated pending journal and plan evidence", async (t) => {
  const wiki = fs.mkdtempSync(path.join(os.tmpdir(), "brain-unrelated-journal-"));
  t.after(() => fs.rmSync(wiki, { recursive: true, force: true }));
  fs.mkdirSync(path.join(wiki, "journal"));
  fs.mkdirSync(path.join(wiki, "plans"));
  const journal = path.join(wiki, "journal", "stat.md");
  const plan = path.join(wiki, "plans", "INDEX.md");
  const pending = "---\npr: pending\nfollow_up_pr: pending\nplan: plans/stat.md\n---\n# Stat\n";
  const planIndex = "| 2026-07-30 | [Stat](stat.md) | completed | — | catalog |\n";
  fs.writeFileSync(journal, pending);
  fs.writeFileSync(plan, planIndex);
  const context = { schemaVersion: 1, repository: "jfusco/ui-design-brain", number: 110, title: "Lockfile maintenance", body: "Closes #111", url: "https://github.com/jfusco/ui-design-brain/pull/110", changedPaths: ["pnpm-lock.yaml"], commits: [] };
  await reconcileMerge(context, wiki);
  assert.equal(fs.readFileSync(journal, "utf8"), pending);
  assert.equal(fs.readFileSync(plan, "utf8"), planIndex);
  await reconcileMerge({ ...context, changedPaths: ["wiki/journal/stat.md"] }, wiki);
  const bound = fs.readFileSync(journal, "utf8");
  assert.ok(bound.includes(`pr: ${context.url}\n`));
  assert.ok(bound.includes(`follow_up_pr: ${context.url}\n`));
  assert.ok(fs.readFileSync(plan, "utf8").includes(context.url));
});

test("every newly filled reference belongs to a journal the source merge changed", async (t) => {
  const wiki = fs.mkdtempSync(path.join(os.tmpdir(), "brain-mixed-journal-"));
  t.after(() => fs.rmSync(wiki, { recursive: true, force: true }));
  fs.mkdirSync(path.join(wiki, "journal"));
  fs.mkdirSync(path.join(wiki, "plans"));
  const owned = path.join(wiki, "journal", "owned.md");
  const unrelated = path.join(wiki, "journal", "unrelated.md");
  const plans = path.join(wiki, "plans", "INDEX.md");
  const unrelatedPlan = path.join(wiki, "plans", "unrelated.md");
  const unrelatedText = "---\npr: pending\nfollow_up_pr: pending\nissue: pending\nplan: plans/unrelated.md\n---\n# Unrelated\n";
  const unrelatedPlanText = "---\nstatus: completed\nevidence: []\n---\n# Unrelated plan\n";
  fs.writeFileSync(owned, "---\npr: pending\nissue: pending\nplan: plans/owned.md\n---\n# Owned\n");
  fs.writeFileSync(unrelated, unrelatedText);
  fs.writeFileSync(unrelatedPlan, unrelatedPlanText);
  fs.writeFileSync(plans, [
    "| 2026-12-01 | [Owned](owned.md) | completed | — | catalog |",
    "| 2026-12-01 | [Unrelated](unrelated.md) | completed | — | catalog |",
    "",
  ].join("\n"));
  const context = { schemaVersion: 1, repository: "jfusco/ui-design-brain", number: 200, title: "Owned change", body: "Closes #201", url: "https://github.com/jfusco/ui-design-brain/pull/200", changedPaths: ["pnpm-lock.yaml", "wiki/journal/owned.md"], commits: [] };
  const assertScoped = (changes) => {
    for (const change of changes.filter((c) => c.startsWith("filled") && c.includes("journal/"))) {
      const journal = change.slice(change.indexOf("journal/"));
      assert.ok(context.changedPaths.includes(`wiki/${journal}`), `${change} is outside the merge inventory`);
    }
    assert.ok(changes.every((c) => !c.includes("unrelated")), changes.join("; "));
    assert.equal(fs.readFileSync(unrelated, "utf8"), unrelatedText);
    assert.equal(fs.readFileSync(unrelatedPlan, "utf8"), unrelatedPlanText);
    assert.match(fs.readFileSync(plans, "utf8"), /^\| 2026-12-01 \| \[Unrelated\]\(unrelated\.md\) \| completed \| — \| catalog \|$/m);
  };

  const first = await reconcileMerge(context, wiki);
  assert.ok(first.changes.includes("filled pr in journal/owned.md"));
  assertScoped(first.changes);
  const bound = fs.readFileSync(owned, "utf8");
  assert.match(bound, /^pr: https:\/\/github\.com\/jfusco\/ui-design-brain\/pull\/200$/m);
  assert.match(bound, /^issue: https:\/\/github\.com\/jfusco\/ui-design-brain\/issues\/201$/m);
  assert.match(fs.readFileSync(plans, "utf8"), /\[Owned\]\(owned\.md\) \| completed \| \[jfusco\/ui-design-brain PR #200\]/);

  // Exact-PR replay with a different inventory still reaches only the journal that cites the PR.
  const replay = await reconcileMerge({ ...context, body: "Closes #201 and #202", changedPaths: ["pnpm-lock.yaml"] }, wiki);
  assert.deepEqual(replay.changes, ["reconciled closing issues in journal/owned.md"]);
  assertScoped(replay.changes);
});

test("manual replay merges closing issues into a journal that already cites the PR", async (t) => {
  const wiki = fs.mkdtempSync(path.join(os.tmpdir(), "brain-prefilled-pr-"));
  t.after(() => fs.rmSync(wiki, { recursive: true, force: true }));
  fs.mkdirSync(path.join(wiki, "journal"));
  const journal = path.join(wiki, "journal", "change.md");
  fs.writeFileSync(journal, "---\npr: https://github.com/verndale/ui-design-brain/pull/43\nissue: pending\ntopics: []\n---\n# Change\n");
  const context = { schemaVersion: 1, repository: "verndale/ui-design-brain", number: 43, title: "Change", body: "Closes #43 and other/repo#12.", url: "https://github.com/verndale/ui-design-brain/pull/43", changedPaths: ["pnpm-lock.yaml"], commits: [] };
  const first = await reconcileMerge(context, wiki);
  const text = fs.readFileSync(journal, "utf8");
  assert.match(text, /^issue: https:\/\/github\.com\/verndale\/ui-design-brain\/issues\/43$/m);
  assert.match(text, /https:\/\/github\.com\/other\/repo\/issues\/12/);
  const second = await reconcileMerge(context, wiki);
  assert.ok(first.changes.length > 0);
  assert.equal(second.changes.length, 0);
});

test("catalog graph adds githubRefs without changing its curated node model", () => {
  const graph = build();
  const node = graph.nodes.find((item) => item.id === "wiki/journal/2026-08-22-standardize-quality-and-graph-lifecycle.md");
  assert.ok(node);
  assert.ok(node.issues.includes("40"));
  assert.ok(node.githubRefs.some((ref) => ref.kind === "issue" && ref.repository === "verndale/ui-design-brain" && ref.number === 40));
  assert.equal(graph.nodes.some((item) => item.type === "github-pr" || item.type === "github-issue"), false);
  assert.ok(graph.nodes.some((item) => item.type === "manifest"));
  assert.ok(graph.edges.some((edge) => edge.type === "catalogs"));
});

function graphNode(id, type, options = {}) {
  return { id, label: id, type, degree: 1, topics: [], aliases: [], bytes: options.bytes || 100, githubRefs: options.githubRefs || [] };
}

const policy = {
  edgeCosts: { topic: 1 },
  hubPenalty: 0.5,
  bytePenaltyPerKiB: 0.05,
  excludedIntermediateTypes: ["wiki-index"],
  intents: {
    why: { preferredTargetTypes: ["wiki-topic"], preferredSourceTypes: ["wiki-journal", "wiki-topic"], allowSourceAsTarget: true },
    wiring: { preferredTargetTypes: ["wiki-topic"], preferredSourceTypes: ["wiki-topic"] },
    impact: { preferredTargetTypes: ["wiki-topic"], preferredSourceTypes: ["wiki-topic"] },
  },
};

test("repo-qualified evidence prefers journal authority and reports byte cost", () => {
  const ref = { kind: "pull-request", repository: "verndale/ui-design-brain", number: 43, url: "https://github.com/verndale/ui-design-brain/pull/43" };
  const journal = graphNode("wiki/journal/change.md", "wiki-journal", { bytes: 180, githubRefs: [ref] });
  const topic = graphNode("wiki/topics/graph-wiki-subsystem.md", "wiki-topic", { bytes: 320, githubRefs: [ref] });
  const result = route({ nodes: [journal, topic], edges: [{ source: journal.id, target: topic.id, type: "topic" }] }, {
    intent: "why",
    query: "verndale/ui-design-brain PR #43",
    policy,
  });
  assert.equal(result.status, "ok");
  assert.equal(result.source.id, journal.id);
  assert.equal(result.itinerary[0].relation, "evidence citation");
  assert.equal(result.totalBytes, 500);
  assert.match(formatRoute(result), /500 B to read/);
  assert.match(formatRoute(result), /Authority: wiki\/journal\/change\.md → wiki\/topics\/graph-wiki-subsystem\.md/);
  assert.match(formatRoute(result), /included because it cites verndale\/ui-design-brain PR #43/);
});

test("byte-weighted routing prefers the compact equal-hop itinerary", () => {
  const compactPolicy = {
    edgeCosts: { topic: 1 },
    hubPenalty: 0,
    bytePenaltyPerKiB: 0.05,
    excludedIntermediateTypes: [],
    intents: {
      why: { preferredSourceTypes: ["wiki-topic"], preferredTargetTypes: ["wiki-topic"] },
      wiring: { preferredSourceTypes: ["wiki-topic"], preferredTargetTypes: ["wiki-topic"] },
      impact: { preferredSourceTypes: ["wiki-topic"], preferredTargetTypes: ["wiki-topic"] },
    },
  };
  const graph = {
    nodes: [
      graphNode("source", "wiki-topic", { bytes: 10 }),
      graphNode("large", "wiki-topic", { bytes: 16384 }),
      graphNode("small", "wiki-topic", { bytes: 16 }),
      graphNode("target", "wiki-topic", { bytes: 10 }),
    ],
    edges: [
      { source: "source", target: "large", type: "topic" },
      { source: "large", target: "target", type: "topic" },
      { source: "source", target: "small", type: "topic" },
      { source: "small", target: "target", type: "topic" },
    ],
  };
  const result = route(graph, { intent: "wiring", from: "source", to: "target", policy: compactPolicy });
  assert.deepEqual(result.itinerary.map((item) => item.id), ["source", "small", "target"]);
  assert.equal(result.totalBytes, 36);
});

test("bare and kind-colliding compact evidence never guess", () => {
  const pr = graphNode("wiki/journal/pr.md", "wiki-journal", { githubRefs: [{ kind: "pull-request", repository: "verndale/repo", number: 7, url: "https://github.com/verndale/repo/pull/7" }] });
  const issue = graphNode("wiki/journal/issue.md", "wiki-journal", { githubRefs: [{ kind: "issue", repository: "verndale/repo", number: 7, url: "https://github.com/verndale/repo/issues/7" }] });
  assert.equal(route({ nodes: [pr, issue], edges: [] }, { intent: "why", query: "#7", policy }).status, "missing-source");
  const result = route({ nodes: [pr, issue], edges: [] }, { intent: "why", query: "verndale/repo#7", policy });
  assert.equal(result.status, "ambiguous-source");
});

test("viewer keeps alias search and renders evidence with safe DOM links", () => {
  const source = read("scripts/graph/viewer/viewer.js");
  assert.match(source, /node\.githubRefs \|\| \[\]/);
  assert.match(source, /\.\.\.\(node\.aliases \|\| \[\]\)/);
  assert.match(source, /link\.textContent = refLabel\(ref\)/);
  assert.match(source, /link\.rel = "noopener noreferrer"/);
  assert.doesNotMatch(source, /insertAdjacentHTML/);
  const browserSource = read("scripts/graph/viewer/routing.js");
  const browser = { window: {} };
  vm.runInNewContext(browserSource, browser);
  assert.equal(
    browser.window.KGRouting.normalizeEvidenceQuery("https://github.com/verndale/ui-design-brain/pull/43?diff=split#discussion"),
    "https://github.com/verndale/ui-design-brain/pull/43",
  );
  assert.equal(
    browser.window.KGRouting.normalizeEvidenceQuery("https://github.com/verndale/ui-design-brain/pull/9007199254740992?diff=split"),
    "https://github.com/verndale/ui-design-brain/pull/9007199254740992?diff=split",
  );
  assert.match(source, /normalizeEvidenceQuery\(e\.target\.value\)/);
  assert.match(source, /formatBytes\(route\.totalBytes\)/);
  assert.match(source, /authority:/);
  const graph = { nodes: [{ id: "a", bytes: 1, degree: 1 }, { id: "b", bytes: 1, degree: 1 }], edges: [{ source: "a", target: "b", type: "missing" }] };
  const intent = { preferredSourceTypes: ["wiki-topic"], preferredTargetTypes: ["wiki-topic"] };
  const safe = { edgeCosts: { topic: 1 }, hubPenalty: 0, bytePenaltyPerKiB: 0, excludedIntermediateTypes: [], intents: { why: intent, wiring: intent, impact: intent } };
  assert.equal(browser.window.KGRouting.hasSafeNumericPolicy({ ...safe, excludedIntermediateTypes: null }, graph), false);
  assert.equal(browser.window.KGRouting.hasSafeNumericPolicy({ ...safe, excludedIntermediateTypes: [null] }, graph), false);
  assert.equal(browser.window.KGRouting.hasSafeNumericPolicy({ ...safe, intents: { ...safe.intents, why: { ...intent, preferredSourceTypes: [null] } } }, graph), false);
  assert.match(policyProblems({ ...safe, excludedIntermediateTypes: [null] })[0], /string array/);
  assert.ok(policyProblems({ ...safe, intents: { ...safe.intents, why: { ...intent, preferredSourceTypes: [null] } } }).some((problem) => /string array/.test(problem)));
  assert.equal(browser.window.KGRouting.shortestPath(graph, "a", "b", safe), null);
});

test("the five workflow identities and focused commands remain stable", () => {
  const quality = read(".github/workflows/quality.yml");
  const commitlint = read(".github/workflows/commitlint.yml");
  const check = read(".github/workflows/wiki-check.yml");
  const merge = read(".github/workflows/wiki-sync.yml");
  const issue = read(".github/workflows/wiki-issue-sync.yml");
  for (const [source, name, job] of [
    [quality, "Quality", "quality"],
    [commitlint, "Commit message lint", "commitlint"],
    [check, "Wiki integrity", "check"],
    [merge, "Sync context wiki", "sync"],
    [issue, "Sync wiki issue state", "sync"],
  ]) {
    assert.match(source, new RegExp(`^name: ${name}$`, "m"));
    assert.match(source, new RegExp(`^ {2}${job}:$`, "m"));
  }
  assert.match(quality, /pnpm run verify:ci/);
  assert.ok(quality.includes("group: quality-${{ github.event.pull_request.number || github.run_id }}"));
  assert.match(quality, /cancel-in-progress: \$\{\{ github\.event_name == 'pull_request' \}\}/);
  assert.ok(quality.includes("git describe --tags --match 'v[0-9]*.[0-9]*.[0-9]*' --abbrev=0 \"$HEAD_SHA\""));
  assert.doesNotMatch(quality, /ci-journal-warn/);
  assert.equal((check.match(/pnpm run wiki:check/g) || []).length, 1);
  assert.match(check, /pull_request:\n {4}branches: \[main\]/);
  assert.match(check, /push:\n {4}branches: \[main\]/);
  assert.match(check, /workflow_dispatch:[\s\S]*verify_bot:/);
  assert.match(check, /if: github\.event_name == 'workflow_dispatch' && inputs\.verify_bot/);
  assert.match(check, /EXPECTED_OWNER: \$\{\{ github\.repository_owner \}\}/);
  assert.ok(check.includes('test "${login,,}" = "${EXPECTED_OWNER,,}"'));
  assert.ok(check.includes(".permissions.push == true"));
});

test("writers enforce replay, pagination, bot auth, race guards, and review branches", () => {
  const merge = read(".github/workflows/wiki-sync.yml");
  const issue = read(".github/workflows/wiki-issue-sync.yml");
  assert.equal((merge.match(/--paginate --slurp/g) || []).length, 2);
  assert.doesNotMatch(merge, /--slurp --jq/);
  assert.match(merge, /workflow_dispatch:[\s\S]*pr_number:/);
  assert.match(merge, /\.merged == true and \.merged_at != null/);
  assert.match(merge, /schemaVersion: 1/);
  assert.match(merge, /\$RUNNER_TEMP\/wiki-files\.json/);
  assert.match(merge, /persist-credentials: false/);
  assert.match(merge, /gh auth setup-git/);
  assert.match(merge, /--force-with-lease/);
  assert.match(merge, /gh pr reopen/);
  assert.match(merge, /git fetch origin "\+refs\/heads\/\$\{branch\}:refs\/remotes\/origin\/\$\{branch\}"/);
  assert.match(merge, /bot\/wiki-sync\/\$\{PR_NUMBER\}/);
  assert.doesNotMatch(merge, /bot\/wiki-sync\/pr-/);
  assert.match(issue, /cron: "30 11 \* \* 1" # Mondays at 11:30 UTC/);
  assert.match(issue, /workflow_dispatch: \{\}/);
  assert.match(issue, /gh pr reopen/);
  assert.match(issue, /git fetch origin "\+refs\/heads\/\$\{branch\}:refs\/remotes\/origin\/\$\{branch\}"/);
  for (const source of [merge, issue]) {
    assert.match(source, /GRAPHIFY_SKIP_HOOK: "1"/);
    assert.doesNotMatch(source, /contents: write|pull-requests: write/);
    assert.match(source, /GH_TOKEN: \$\{\{ secrets\.BOT_TOKEN \}\}/);
  }
});

const PNPM_WORKFLOWS = ["commitlint", "quality", "release", "wiki-check", "wiki-issue-sync", "wiki-sync"];
const OBSOLETE_PNPM_PROVISIONING = [
  /corepack\s+prepare/,
  /corepack\s+use/,
  /corepack\s+install\s+(?:-g|--global)/,
  /pnpm@\d/,
  /pnpm\/action-setup/,
  /npm\s+(?:i|install|add)\b[^\n]*\bpnpm\b/,
  /npx\s+[^\n]*\bpnpm@/,
  /(?:^|\s)(?:PNPM_VERSION|pnpm-version|pnpm_version)\s*[:=]/m,
];

function pnpmProvisioningProblems(source) {
  const problems = [];
  const lines = source.split("\n");
  const provision = lines.findIndex((line) => /^\s*run:\s*corepack enable && corepack install\s*$/.test(line));
  const firstPnpm = lines.findIndex((line) => /(?:^|[\s"'`(|;&])pnpm\s/.test(line) && !/name:/.test(line));
  if (provision === -1) problems.push("missing `corepack enable && corepack install`");
  else if (firstPnpm !== -1 && firstPnpm < provision) problems.push("pnpm runs before Corepack provisioning");
  for (const pattern of OBSOLETE_PNPM_PROVISIONING) {
    if (pattern.test(source)) problems.push(`obsolete pnpm provisioning ${pattern}`);
  }
  return problems;
}

test("every pnpm workflow provisions the manifest pin only through Corepack", () => {
  const workflowDir = path.join(ROOT, ".github", "workflows");
  const discovered = fs.readdirSync(workflowDir)
    .filter((file) => /\.ya?ml$/.test(file))
    .filter((file) => /\bpnpm\b/.test(fs.readFileSync(path.join(workflowDir, file), "utf8")))
    .map((file) => file.replace(/\.ya?ml$/, ""))
    .sort();
  assert.deepEqual(discovered, PNPM_WORKFLOWS, "update PNPM_WORKFLOWS when a workflow starts or stops using pnpm");
  for (const name of PNPM_WORKFLOWS) {
    const source = read(`.github/workflows/${name}.yml`);
    assert.match(source, /node-version: ["']24\.14\.0["']/, name);
    assert.deepEqual(pnpmProvisioningProblems(source), [], name);
  }
  const pkg = JSON.parse(read("package.json"));
  assert.match(pkg.packageManager, /^pnpm@\d+\.\d+\.\d+(?:\+sha\d+\.[0-9a-f]+)?$/);
});

test("the pnpm provisioning guard rejects obsolete hard-coded alternatives", () => {
  const good = [
    "      - name: Enable pnpm via Corepack",
    "        run: corepack enable && corepack install",
    "      - run: pnpm install --frozen-lockfile",
  ].join("\n");
  assert.deepEqual(pnpmProvisioningProblems(good), []);
  const obsolete = [
    "        run: corepack enable && corepack prepare pnpm@11.1.1 --activate",
    "        run: corepack enable && corepack install && corepack prepare pnpm@11.1.1 --activate",
    "        run: corepack enable && corepack install\n        run: corepack use pnpm@12.26.0",
    "        run: corepack enable && corepack install\n        run: corepack install -g pnpm@12.26.0",
    "        run: corepack enable && corepack install\n      - uses: pnpm/action-setup@v4",
    "        run: corepack enable && corepack install\n        run: npm install -g pnpm@11.1.1",
    "        run: corepack enable && corepack install\n        run: npx pnpm@11.1.1 install",
    "        run: corepack enable && corepack install\n    env:\n      PNPM_VERSION: 11.1.1",
  ];
  for (const source of obsolete) {
    assert.notDeepEqual(pnpmProvisioningProblems(`${source}\n      - run: pnpm install`), [], source);
  }
  assert.notDeepEqual(pnpmProvisioningProblems("      - run: pnpm install\n        run: corepack enable && corepack install"), []);
  assert.notDeepEqual(pnpmProvisioningProblems("      - run: pnpm install"), []);
});

test("runtime and standalone Commitlint are pinned", () => {
  const commitlint = read(".github/workflows/commitlint.yml");
  assert.equal((commitlint.match(/pnpm run lint:commit/g) || []).length, 2);
  assert.match(commitlint, /pnpm run lint:pr/);
  const pkg = JSON.parse(read("package.json"));
  assert.equal(pkg.devDependencies["@commitlint/cli"], "20.5.3");
  assert.match(read("commitlint.config.cjs"), /@commitlint\/config-conventional/);
  assert.equal(read(".husky/commit-msg"), '#!/usr/bin/env sh\npnpm run lint:commit --edit "$1"\n');
});

test("large paginated fixtures flatten to one valid file and commit array", () => {
  const pages = Array.from({ length: 3 }, (_, page) => Array.from({ length: 125 }, (_, index) => ({ filename: `p${page}-${index}.md` })));
  const files = spawnSync("jq", ["-c", "map(.[] | .filename)"], { input: JSON.stringify(pages), encoding: "utf8" });
  assert.equal(files.status, 0, files.stderr);
  assert.equal(JSON.parse(files.stdout).length, 375);
  const commits = spawnSync("jq", ["-c", 'map(.[] | {hash: .sha, subject: (.commit.message | split("\\n")[0])})'], {
    input: '[[{"sha":"a1","commit":{"message":"first\\nbody"}}],[{"sha":"b2","commit":{"message":"second"}}]]',
    encoding: "utf8",
  });
  assert.equal(commits.status, 0, commits.stderr);
  assert.equal(commits.stdout.trim(), '[{"hash":"a1","subject":"first"},{"hash":"b2","subject":"second"}]');
});

test("issue refresh caches repeated repository-and-number lookups", () => {
  const topics = fs.mkdtempSync(path.join(os.tmpdir(), "brain-wiki-issue-cache-"));
  const url = "https://github.com/other/repo/issues/12";
  fs.writeFileSync(path.join(topics, "a.md"), `# A\n\n## Open threads\n\n- [other/repo issue #12](${url})\n`);
  fs.writeFileSync(path.join(topics, "b.md"), `# B\n\n## Open threads\n\n- [same evidence](${url})\n`);
  const calls = [];
  const changes = refresh(topics, (number, repository) => {
    calls.push(`${repository}#${number}`);
    return "closed";
  });
  assert.deepEqual(calls, ["other/repo#12"]);
  assert.equal(changes.length, 2);
});

test("issue refresh closes a line only after every cited issue is confirmed closed", () => {
  const topics = fs.mkdtempSync(path.join(os.tmpdir(), "brain-wiki-multi-issue-"));
  const first = "https://github.com/verndale/ui-design-brain/issues/43";
  const second = "https://github.com/other/repo/issues/12";
  fs.writeFileSync(path.join(topics, "multi.md"), `# Multi\n\n## Open threads\n\n- [first](${first}) and [second](${second})\n`);
  const calls = [];
  const partial = refresh(topics, (number, repository) => {
    calls.push(`${repository}#${number}`);
    return number === "43" ? "closed" : null;
  });
  assert.deepEqual(calls, ["verndale/ui-design-brain#43", "other/repo#12"]);
  assert.equal(partial.length, 0);
  assert.doesNotMatch(fs.readFileSync(path.join(topics, "multi.md"), "utf8"), /— closed/);
  assert.equal(refresh(topics, () => "closed").length, 1);
  assert.match(fs.readFileSync(path.join(topics, "multi.md"), "utf8"), /— closed/);
  const beforeUncertain = fs.readFileSync(path.join(topics, "multi.md"), "utf8");
  assert.equal(refresh(topics, (number) => number === "43" ? "open" : null).length, 0);
  assert.equal(fs.readFileSync(path.join(topics, "multi.md"), "utf8"), beforeUncertain);
});

test("issue refresh ignores fenced citations and headings", (t) => {
  const topics = fs.mkdtempSync(path.join(os.tmpdir(), "brain-wiki-fences-"));
  t.after(() => fs.rmSync(topics, { recursive: true, force: true }));
  const file = path.join(topics, "fences.md");
  fs.writeFileSync(file, "# T\n\n## Open threads\n\n```md\n## Decisions\n- [fenced](https://github.com/other/repo/issues/90)\n```\n~~~txt\n- [fenced too](https://github.com/other/repo/issues/91)\n~~~\n````md\n```js\n## Decisions\n```\n- [still fenced](https://github.com/other/repo/issues/94)\n````\n- [live](https://github.com/other/repo/issues/92)\n## Decisions\n- [outside](https://github.com/other/repo/issues/93)\n");
  const calls = [];
  assert.equal(refresh(topics, (number) => { calls.push(number); return "closed"; }).length, 1);
  assert.deepEqual(calls, ["92"]);
  assert.doesNotMatch(fs.readFileSync(file, "utf8"), /issues\/(?:90|91|93|94)\) — closed/);
});

test("issue refresh refuses child and wiki-root symlinks", (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "brain-wiki-symlink-"));
  const external = fs.mkdtempSync(path.join(os.tmpdir(), "brain-wiki-external-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  t.after(() => fs.rmSync(external, { recursive: true, force: true }));
  const topics = path.join(root, "wiki", "topics");
  const externalTopics = path.join(external, "topics");
  fs.mkdirSync(topics, { recursive: true });
  fs.mkdirSync(externalTopics, { recursive: true });
  const outside = path.join(externalTopics, "outside.md");
  fs.writeFileSync(outside, "# Outside\n\n## Open threads\n\n- [issue](https://github.com/other/repo/issues/99)\n");
  fs.symlinkSync(outside, path.join(topics, "linked.md"));
  fs.symlinkSync(external, path.join(root, "linked-wiki"));
  let calls = 0;
  assert.equal(refresh(topics, () => { calls++; return "closed"; }).length, 0);
  assert.equal(refresh(path.join(root, "linked-wiki", "topics"), () => { calls++; return "closed"; }).length, 0);
  assert.equal(calls, 0);
  assert.doesNotMatch(fs.readFileSync(outside, "utf8"), /— closed/);
});

test("pre-commit lifecycle is contamination-safe, skippable, and fail-open", () => {
  const helper = read("scripts/graph/pre-commit.cjs");
  const hook = read(".husky/pre-commit");
  assert.match(helper, /\["ls-files", "--others", "--exclude-standard"\]/);
  assert.match(helper, /GRAPHIFY_SKIP_HOOK === "1"/);
  assert.match(helper, /catch \{/);
  assert.match(hook, /node scripts\/graph\/pre-commit\.cjs \|\|/);
  assert.equal(isGraphInput("skills/ui-design-brain/patterns/accordion.md"), true);
  assert.equal(isGraphInput("skills/ui-design-brain/patterns-manifest.json"), true);
  assert.equal(isGraphInput("scripts/wiki/lib/github.cjs"), true);
  assert.equal(isGraphInput("scripts/graph/data/graph.json"), false);
  assert.equal(normalize(".\\wiki\\topics\\demo.md"), "wiki/topics/demo.md");
});

test("AGENTS carries the deterministic route-first wiki contract", () => {
  const guide = read("AGENTS.md");
  assert.match(guide, /exact current-code, file, symbol, or command question[\s\S]*do not load history/);
  assert.match(guide, /direct single-topic history or rationale question[\s\S]*wiki\/INDEX\.md/);
  assert.match(guide, /cross-page why, wiring, ownership, or impact question[\s\S]*scripts\/wiki\/navigate\.cjs/);
  assert.match(guide, /deterministic weighted shortest route/);
  assert.match(guide, /Read itinerary pages sequentially, never speculatively in parallel/);
  assert.match(guide, /rerun with one returned exact ID/);
  assert.match(guide, /rg -n --fixed-strings/);
  assert.match(guide, /Never read generated graph JSON directly/);
  assert.match(guide, /ask one focused question/);
});
