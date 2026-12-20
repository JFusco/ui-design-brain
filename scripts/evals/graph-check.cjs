#!/usr/bin/env node
"use strict";

const { build, render, danglingEdges } = require("../graph/build-graph.cjs");
const { loadPolicy, policyProblems } = require("../graph/routing.cjs");

function run() {
  const graph = build({ rejectRetiredConnectionsLinks: true });
  const dangling = danglingEdges(graph);
  const checks = [
    ["two builds are byte-identical (deterministic)", render(graph) === render(build({ rejectRetiredConnectionsLinks: true })), []],
    ["no edges with unresolved endpoints", dangling.length === 0, dangling.map(d => `${d.type}: ${d.source} -> ${d.target}`)],
  ];
  try {
    const problems = policyProblems(loadPolicy(), graph);
    checks.push(["routing policy covers the relationship model", problems.length === 0, problems]);
  } catch (error) {
    checks.push(["routing policy parses", false, [error.message]]);
  }
  for (const [label, ok, details] of checks) {
    console.log(`${ok ? "PASS" : "FAIL"} ${label}`);
    for (const detail of details) console.log(`  - ${detail}`);
  }
  if (checks.some(([, ok]) => !ok)) process.exitCode = 1;
  else console.log(`PASS Knowledge relationship integrity (${checks.length} cases).`);
}
if (require.main === module) run();
module.exports = { run };
