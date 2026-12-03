import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseConventionalCommit, extractPrNumber } from '../src/index.ts';
import { listCommits, getCurrentBranch } from '../src/git.ts';

test('parses conventional commits', () => {
  const c = parseConventionalCommit('feat(auth): add login #42');
  assert.equal(c.type, 'feat');
  assert.equal(c.scope, 'auth');
  assert.equal(c.breaking, false);
  assert.equal(c.subject, 'add login #42');
  const b = parseConventionalCommit('feat!: drop old api');
  assert.equal(b.breaking, true);
  const plain = parseConventionalCommit('random message');
  assert.equal(plain.type, 'other');
});

test('extracts PR number', () => {
  assert.equal(extractPrNumber('feat: x (#123)'), 123);
  assert.equal(extractPrNumber('no pr'), null);
});

function makeRepo(): string {
  const dir = mkdtempSync(join(tmpdir(), 'rq-git-'));
  const run = (...args: string[]) => execFileSync('git', args, { cwd: dir, stdio: 'ignore' });
  run('init', '-b', 'main');
  run('config', 'user.email', 't@t');
  run('config', 'user.name', 't');
  writeFileSync(join(dir, 'a.txt'), 'a');
  run('add', '.');
  run('commit', '-m', 'feat(core): initial commit #1');
  writeFileSync(join(dir, 'b.txt'), 'b');
  run('add', '.');
  run('commit', '-m', 'fix: bug fix #2');
  return dir;
}

test('lists commits in a range with files', async () => {
  const dir = makeRepo();
  try {
    const commits = await listCommits(dir, 'HEAD~1..HEAD');
    assert.equal(commits.length, 1);
    assert.equal(commits[0].conventional.type, 'fix');
    assert.equal(commits[0].prNumber, 2);
    assert.deepEqual(commits[0].files, ['b.txt']);
    const branch = await getCurrentBranch(dir);
    assert.equal(branch, 'main');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('getPreviousTag returns null without tags', async () => {
  const dir = makeRepo();
  try {
    const { getPreviousTag } = await import('../src/git.ts');
    assert.equal(await getPreviousTag(dir), null);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('getPreviousTag returns latest tag', async () => {
  const dir = makeRepo();
  try {
    execFileSync('git', ['tag', 'v1.0.0'], { cwd: dir, stdio: 'ignore' });
    const { getPreviousTag } = await import('../src/git.ts');
    assert.equal(await getPreviousTag(dir), 'v1.0.0');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('listCommits with single-ref range works', async () => {
  const dir = makeRepo();
  try {
    const commits = await listCommits(dir, 'HEAD');
    assert.ok(commits.length >= 1);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
