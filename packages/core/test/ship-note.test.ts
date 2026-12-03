import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  generateShipNote, groupChangesByImpact, scoreRisks, draftRollback, nextShipAction,
  type Commit,
} from '../src/index.ts';

function commit(subject: string, files: string[] = [], prNumber: number | null = null): Commit {
  const m = subject.match(/^([a-zA-Z]+)(?:\(([^)]+)\))?(!)?(?::)\s*(.*)$/);
  const type = m ? m[1].toLowerCase() : 'other';
  const breaking = m?.[3] === '!';
  const subj = m ? m[4].trim() : subject;
  return {
    hash: 'abc123', shortHash: 'abc1234', author: 't', email: 't@t', date: '2026-01-01',
    subject, body: '', prNumber,
    conventional: { type, scope: m?.[2] ?? null, breaking, subject: subj, raw: subject },
    files,
  };
}

test('groups changes by impact', () => {
  const commits = [
    commit('feat!: drop api #1'),
    commit('feat(ui): add button #2'),
    commit('fix: crash #3'),
    commit('docs: readme #4'),
    commit('chore: bump deps #5'),
  ];
  const groups = groupChangesByImpact(commits);
  assert.deepEqual(groups.map((g) => g.impact), ['breaking', 'feature', 'fix', 'docs', 'chore']);
});

test('risk scoring flags breaking, failures, migrations', () => {
  const commits = [commit('feat!: breaking #1', ['src/migration.sql']), commit('fix: bug #2', ['src/a.ts'])];
  const { score, items } = scoreRisks({
    commits,
    testResults: { total: 10, passed: 8, failed: 2, skipped: 0, areas: { core: { total: 10, passed: 8, failed: 2, skipped: 0 } }, source: 'json' },
  });
  assert.ok(score >= 50);
  assert.ok(items.some((i) => i.message.includes('breaking')));
  assert.ok(items.some((i) => i.message.includes('test failure')));
  assert.ok(items.some((i) => i.message.includes('Migration')));
});

test('rollback drafts previous tag and migration note', () => {
  const commits = [commit('feat!: breaking #1', ['db/migration.sql'])];
  const rb = draftRollback({ commits, previousTag: 'v1.2.0', branch: 'main' });
  assert.match(rb, /v1\.2\.0/);
  assert.match(rb, /migration/i);
  assert.match(rb, /main/);
});

test('next action: fix failures, hold on high risk, flag for breaking', () => {
  const commits = [commit('feat!: breaking #1')];
  const fail = nextShipAction({ commits, testResults: { total: 5, passed: 3, failed: 2, skipped: 0, areas: {}, source: 'json' } }, 10);
  assert.match(fail, /failing test/);
  const hold = nextShipAction({ commits, testResults: null }, 60);
  assert.match(hold, /Hold/);
  const flag = nextShipAction({ commits, testResults: { total: 5, passed: 5, failed: 0, skipped: 0, areas: {}, source: 'json' } }, 10);
  assert.match(flag, /feature flag/);
});

test('generateShipNote produces full note', () => {
  const commits = [
    commit('feat!: drop api #1', ['src/a.ts', 'src/b.ts'], 1),
    commit('fix: crash #2', ['src/c.ts'], 2),
  ];
  const note = generateShipNote({
    commits,
    testResults: { total: 4, passed: 4, failed: 0, skipped: 0, areas: {}, source: 'json' },
    previousTag: 'v1.0.0',
    branch: 'main',
  });
  assert.match(note.summary, /2 commits/);
  assert.match(note.summary, /#1/);
  assert.equal(note.stats.breaking, 1);
  assert.equal(note.stats.prs.length, 2);
  assert.ok(note.changes.length === 2);
  assert.ok(note.rollback.includes('v1.0.0'));
  assert.ok(note.nextAction.length > 0);
});
