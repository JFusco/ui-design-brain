'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { pathToFileURL } = require('node:url');
const ROOT = path.resolve(__dirname, '../..');
const { filterReleaseCommits } = require(path.join(ROOT, 'scripts/release-commits.cjs'));
const { analyzeCommits } = require(path.join(ROOT, 'scripts/semantic-release-analyzer.cjs'));
const { generateNotes } = require(path.join(ROOT, 'scripts/semantic-release-notes.cjs'));
const { waitForRegistry } = require(path.join(ROOT, 'scripts/registry-readiness.cjs'));
const { releasePayload } = require(path.join(ROOT, 'scripts/notify-pin-courier.cjs'));
const config = require(path.join(ROOT, '.releaserc.cjs'));
const options = config.plugins[0][1];
const logger = { log() {}, error() {}, success() {} };

const histories = [
  ['ordinary maintenance', ['chore(deps): bump tool [skip release]'], null],
  ['security maintenance', ['chore(deps): bump tool [SECURITY] [skip release]'], null],
  ['merge maintenance', ['chore(deps): bump tool [skip release]', 'Merge pull request #1 from renovate/tool'], null],
  ['squash maintenance', ['chore(deps): bump tool [skip release]\n\nMaintenance squashed.'], null],
  ['marked breaking header', ['feat(api)!: replace API [skip release]'], null],
  ['marked breaking footer', ['feat(api): replace API\n\nBREAKING CHANGE: replaced\n\n[skip release]'], null],
  ['marker in body', ['fix(api): generated work\n\n[skip release]'], null],
  ['mixed marked head', ['fix(api): correct output', 'chore(deps): bump tool [skip release]'], 'patch'],
  ['mixed marked breaking', ['feat(api)!: replace API [skip release]', 'feat(api): add endpoint'], 'minor'],
  ['patch control', ['fix(api): correct output'], 'patch'],
  ['minor control', ['feat(api): add endpoint'], 'minor'],
  ['major control', ['feat(api)!: replace API'], 'major'],
];

for (const [name, messages, expected] of histories) {
  test(`analyzer preserves release policy: ${name}`, async () => {
    const commits = Object.freeze(messages.map((message, i) => Object.freeze({ message, hash: String(i).padStart(40, 'a') })));
    const context = Object.freeze({ cwd: ROOT, commits, logger });
    assert.equal(await analyzeCommits(options, context), expected);
    assert.equal(context.commits, commits);
    assert.deepEqual(commits.map(c => c.message), messages);
  });
}

test('filter is literal, case sensitive, and leaves the input untouched', () => {
  const commits = [{ message: 'fix(api): keep [SKIP RELEASE]' }, { message: 'fix(api): omit\n\n[skip release]' }];
  assert.deepEqual(filterReleaseCommits(commits), [commits[0]]);
  assert.equal(commits.length, 2);
});

test('release notes omit marked commits without changing legitimate release notes', async () => {
  const context = { cwd: ROOT, logger,
    commits: [{ hash: 'a'.repeat(40), message: 'fix(api): visible fix' }, { hash: 'b'.repeat(40), message: 'feat(api)!: hidden change [skip release]' }],
    options: { repositoryUrl: 'https://github.com/JFusco/example.git' },
    lastRelease: { version: '1.0.0', gitTag: 'v1.0.0', gitHead: 'c'.repeat(40) },
    nextRelease: { version: '1.0.1', gitTag: 'v1.0.1', gitHead: 'd'.repeat(40) },
  };
  const notes = await generateNotes({ preset: 'conventionalcommits' }, context);
  assert.match(notes, /visible fix/);
  assert.doesNotMatch(notes, /hidden change|skip release/);
  assert.equal(context.commits.length, 2);
  if (ROOT.endsWith('cms-field-vocabulary')) {
    const headings = [...notes.matchAll(/^## (.+)$/gm)].map(m => m[1]);
    assert.deepEqual(headings, ['Summary', 'Breaking changes', 'Features', 'Fixes', 'Other changes']);
  }
});

test('real semantic-release Git fixtures suppress publish, tags and dispatch on reruns', async () => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'release-policy-'));
  const git = (cwd, ...args) => execFileSync('git', args, { cwd, env: { PATH: process.env.PATH, HOME: temp, GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: os.devNull }, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  try {
    for (const [name, messages, expected] of histories) {
      const cwd = path.join(temp, name.replaceAll(' ', '-'));
      const remote = `${cwd}.git`;
      fs.mkdirSync(cwd);
      git(temp, 'init', '--bare', '--initial-branch=main', remote);
      assert.equal(git(remote, 'symbolic-ref', 'HEAD'), 'refs/heads/main');
      git(cwd, 'init', '-b', 'main');
      git(cwd, 'config', 'user.name', 'Release fixture');
      git(cwd, 'config', 'user.email', 'fixture@example.invalid');
      git(cwd, 'commit', '--allow-empty', '-m', 'chore(repo): initialize');
      git(cwd, 'tag', 'v1.0.0');
      git(cwd, 'remote', 'add', 'origin', pathToFileURL(remote).href);
      git(cwd, 'push', '--tags', '-u', 'origin', 'main');
      if (name === 'merge maintenance' || name === 'squash maintenance') {
        git(cwd, 'switch', '-c', 'maintenance');
        git(cwd, 'commit', '--allow-empty', '-m', 'chore(deps): bump tool [skip release]');
        git(cwd, 'commit', '--allow-empty', '-m', 'chore(deps): patch tool [SECURITY] [skip release]');
        git(cwd, 'switch', 'main');
        if (name === 'merge maintenance') {
          git(cwd, 'commit', '--allow-empty', '-m', 'chore(repo): advance main [skip release]');
          git(cwd, 'merge', '--no-ff', 'maintenance', '-m', messages.at(-1));
          assert.equal(git(cwd, 'rev-list', '--parents', '-n', '1', 'HEAD').split(' ').length, 3);
        } else {
          git(cwd, 'merge', '--squash', 'maintenance');
          git(cwd, 'commit', '--allow-empty', '-m', messages.at(-1));
          assert.equal(git(cwd, 'rev-list', '--count', 'v1.0.0..HEAD'), '1');
        }
      } else for (const message of messages) git(cwd, 'commit', '--allow-empty', '-m', message);
      const output = path.join(temp, 'result.json');
      const env = { PATH: process.env.PATH, HOME: temp, GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: os.devNull, GIT_AUTHOR_NAME: 'Fixture',
        GIT_AUTHOR_EMAIL: 'fixture@example.invalid', GIT_COMMITTER_NAME: 'Fixture',
        GIT_COMMITTER_EMAIL: 'fixture@example.invalid' };
      execFileSync(process.execPath, [path.join(ROOT, 'scripts/tests/fixtures/release-run.cjs'),
        cwd, pathToFileURL(remote).href, output], { env, stdio: ['ignore', 'pipe', 'pipe'] });
      const result = JSON.parse(fs.readFileSync(output, 'utf8'));
      assert.equal(result.type, expected, name);
      const count = expected ? 1 : 0;
      assert.deepEqual(result.effects, { publish: count, dispatch: count }, name);
      assert.equal(git(cwd, 'tag').split('\n').length, count + 1, name);
      assert.equal(result.rerun, false, `${name} manual rerun`);
    }
  } finally { fs.rmSync(temp, { recursive: true, force: true }); }
});

test('registry readiness requires version and tarball, with explicit timeout', async () => {
  const base = { name: 'example', version: '1.0.0', attempts: 2, sleep: async () => {} };
  assert.equal(await waitForRegistry({ ...base, fetch: async (_url, opts) => opts.method === 'HEAD'
    ? { ok: true } : { ok: true, json: async () => ({ versions: { '1.0.0': { dist: { tarball: 'https://example.invalid/package.tgz' } } } }) } }), 'ready');
  assert.equal(await waitForRegistry({ ...base, fetch: async () => ({ ok: false }) }), 'timeout');
  assert.equal(await waitForRegistry({ ...base, fetch: async () => { throw new Error('unavailable'); } }), 'timeout');
});

test('publication summaries expose readiness errors and partial notification failure', () => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'release-summary-'));
  try {
    for (const [registry, token, notify, exit] of [['ready', 'success', 'success', 0], ['timeout', 'success', 'success', 0], ['error', 'failure', 'skipped', 1], ['ready', 'success', 'failure', 1]]) {
      const file = path.join(temp, 'summary');
      fs.writeFileSync(file, '');
      const result = require('node:child_process').spawnSync(process.execPath, ['scripts/release-notification-summary.cjs'], { cwd: ROOT,
        env: { ...process.env, GITHUB_STEP_SUMMARY: file, REGISTRY_STATUS: registry, REGISTRY_OUTCOME: registry === 'error' ? 'failure' : 'success', TOKEN_OUTCOME: token, NOTIFY_OUTCOME: notify }, encoding: 'utf8' });
      assert.equal(result.status, exit);
      assert.match(fs.readFileSync(file, 'utf8'), new RegExp(`Registry: ${registry}`));
      assert.match(fs.readFileSync(file, 'utf8'), new RegExp(`Notification: ${exit ? 'failed' : 'accepted'}`));
    }
  } finally { fs.rmSync(temp, { recursive: true, force: true }); }
});

test('notification replay contains only a repository dispatch, with metadata as JSON data', () => {
  const payload = releasePayload({ publisher: 'JFusco/example', name: 'example', version: '1.0.1', revision: 'a'.repeat(40) });
  assert.equal(payload.event_type, 'package-released');
  assert.deepEqual(Object.keys(payload.client_payload), ['publisher', 'package', 'version', 'revision', 'release_url']);
  const workflow = fs.readFileSync(path.join(ROOT, '.github/workflows/release.yml'), 'utf8');
  assert.match(workflow, /timeout-minutes: 12/);
  assert.doesNotMatch(workflow, /head_commit.message|uses: actions\/[^\n]+@v\d/);
  assert.match(workflow, /REGISTRY_OUTCOME: \$\{\{ steps.registry.outcome \}\}/);
  assert.match(workflow, /TOKEN_OUTCOME: \$\{\{ steps.courier.outcome \}\}/);
});

test('release markers do not weaken the existing breaking-body preflight guard', () => {
  const { validateReleaseCommit } = require('../check-release-commit.cjs');
  for (const body of ['BREAKING CHANGE: replaced', 'BREAKING CHANGE: replaced\n\n[skip release]']) {
    assert.ok(validateReleaseCommit({ subject: 'feat(api): replace API', body }).length > 0);
  }
  assert.deepEqual(validateReleaseCommit({ subject: 'feat(api)!: replace API [skip release]', body: '' }), []);
});


test('notification CLI failure and notification-only replay never invoke publication', () => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'release-dispatch-'));
  try {
    const cli = path.join(temp, 'gh');
    fs.writeFileSync(cli, `#!/usr/bin/env node
const fs = require('node:fs');
fs.appendFileSync(process.env.FAKE_RECEIPT, JSON.stringify({args:process.argv.slice(2),body:JSON.parse(fs.readFileSync(0,'utf8'))}) + '\\n');
process.exit(Number(process.env.FAKE_GH_EXIT));
`, { mode: 0o700 });
    const sentinel = path.join(temp, 'publication-attempt');
    for (const tool of ['npm', 'pnpm']) fs.writeFileSync(path.join(temp, tool), `#!/usr/bin/env node\nrequire('node:fs').writeFileSync(process.env.FAKE_PUBLICATION, 'attempted');\nprocess.exit(97);\n`, { mode: 0o700 });
    for (const status of [1, 0]) {
      const receipt = path.join(temp, `receipt-${status}.jsonl`);
      const result = require('node:child_process').spawnSync(process.execPath, ['scripts/notify-pin-courier.cjs'], {
        cwd: ROOT, encoding: 'utf8', env: { PATH: `${temp}${path.delimiter}${process.env.PATH}`, HOME: temp,
          GH_TOKEN: 'fixture-only', GITHUB_REPOSITORY: 'JFusco/example', FAKE_GH_EXIT: String(status), FAKE_RECEIPT: receipt, FAKE_PUBLICATION: sentinel },
      });
      assert.equal(result.status === 0, status === 0);
      const calls = fs.readFileSync(receipt, 'utf8').trim().split('\n').map(line => JSON.parse(line));
      assert.equal(calls.length, 1);
      const [observed] = calls;
      assert.deepEqual(observed.args, ['api', '--method', 'POST', 'repos/JFusco/renovate-config/dispatches', '--input', '-']);
      assert.equal(observed.body.event_type, 'package-released');
      assert.match(observed.body.client_payload.revision, /^[a-f0-9]{40}$/);
      assert.equal(observed.body.client_payload.version, require(path.join(ROOT, 'package.json')).version);
      assert.equal(fs.existsSync(sentinel), false);
    }
  } finally { fs.rmSync(temp, { recursive: true, force: true }); }
});

test('only a breaking footer in column one raises a fix to major', async () => {
  // Exercise the parser directly. Release preflight separately rejects breaking bodies.
  for (const [indent, expected] of [['', 'major'], [' ', 'patch']]) {
    const message = `fix(api): change format\n\n${indent}BREAKING CHANGE: prior format removed`;
    const release = await analyzeCommits(options, {
      cwd: process.cwd(), env: {}, logger: { log() {} },
      commits: [{ message, hash: 'a'.repeat(40) }],
    });
    assert.equal(release, expected, JSON.stringify(message));
  }
});

test('the release host uses the project GitHub plugin and rejects a different repository', async () => {
  const entry = require.resolve('@semantic-release/github');
  const configured = config.plugins.filter(plugin => plugin[0] === entry);
  assert.equal(configured.length, 1, 'resolve the project pin before semantic-release searches its bundled plugins');
  const [[plugin, settings]] = configured;
  const { verifyConditions } = await import(pathToFileURL(plugin).href);
  const repositoryUrl = 'https://github.com/example/fixture.git';
  const context = {
    cwd: process.cwd(),
    env: { GITHUB_TOKEN: 'offline-fixture', GITHUB_ACTION: 'ci' },
    logger: { log() {}, error() {} },
    options: { repositoryUrl, dryRun: true },
  };
  const requests = [];
  const verify = cloneUrl => verifyConditions({ ...settings }, context, {
    Octokit: class {
      async request(route, { owner, repo }) {
        requests.push([route, owner, repo]);
        return { data: { clone_url: cloneUrl, permissions: { push: true } } };
      }
    },
  });

  await verify(repositoryUrl);
  await assert.rejects(verify('https://github.com/example/other.git'), error =>
    error.errors?.some(item => item.code === 'EMISMATCHGITHUBURL'),
  );
  const expected = ['GET /repos/{owner}/{repo}', 'example', 'fixture'];
  assert.deepEqual(requests, [expected, expected]);
});

async function npmPlugin() {
  const entry = require.resolve('@semantic-release/npm');
  const configured = config.plugins.filter(plugin => plugin[0] === entry);
  assert.equal(configured.length, 1, 'resolve the project npm plugin before the bundled copy');
  const [[plugin, settings]] = configured;
  assert.equal(settings.npmPublish, true);
  const { verifyConditions } = await import(pathToFileURL(plugin).href);
  // Exercise manifest checks without verifying credentials or publishing.
  return pkgRoot => verifyConditions(
    { ...settings, pkgRoot, npmPublish: false },
    { cwd: ROOT, env: {}, options: {}, logger: { log() {} } },
  );
}

test('the project npm plugin accepts the package manifest offline', async () => {
  const verify = await npmPlugin();
  await verify('.');
});

test('the project npm plugin rejects a missing package manifest', async () => {
  const verify = await npmPlugin();
  await assert.rejects(
    verify('nonexistent-package-root'),
    error => error.errors?.some(item => item.code === 'ENOPKG'),
  );
});
