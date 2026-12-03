import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scoreRisks, nextShipAction, draftRollback, type Commit } from '../src/index.ts';

function commit(subject: string, files: string[] = []): Commit {
  const m = subject.match(/^([a-zA-Z]+)(?:\(([^)]+)\))?(!)?(?::)\s*(.*)$/);
  return {
    hash: 'h', shortHash: 'h', author: 't', email: 't@t', date: '2026-01-01',
    subject, body: '', prNumber: null,
    conventional: { type: m ? m[1].toLowerCase() : 'other', scope: m?.[2] ?? null, breaking: m?.[3] === '!', subject: m ? m[4].trim() : subject, raw: subject },
    files,
  };
}

test('no test results adds 10 risk', () => {
  const { score, items } = scoreRisks({ commits: [commit('fix: x')] });
  assert.equal(score, 10);
  assert.ok(items.some((i) => i.message.includes('No test results')));
});

test('large file surface adds risk', () => {
  const files = Array.from({ length: 25 }, (_, i) => `src/f${i}.ts`);
  const { score, items } = scoreRisks({ commits: [commit('feat: big', files)], testResults: { total: 1, passed: 1, failed: 0, skipped: 0, areas: {}, source: 'json' } });
  assert.ok(score >= 15);
  assert.ok(items.some((i) => i.message.includes('Large change surface')));
});

test('screenshot flags add risk', () => {
  const { score, items } = scoreRisks({
    commits: [commit('feat: ui')],
    testResults: { total: 1, passed: 1, failed: 0, skipped: 0, areas: {}, source: 'json' },
    screenshotDiff: {
      added: [{ name: 'a.png', path: 'a', size: 10, mtimeMs: 0, hash: 'h' }],
      removed: [],
      changed: [{ name: 'b.png', sizeDelta: 100, beforeSize: 10, afterSize: 110 }],
      unchanged: [],
      flags: [],
    },
  });
  assert.ok(score >= 15);
  assert.ok(items.some((i) => i.message.includes('Screenshots added')));
  assert.ok(items.some((i) => i.message.includes('changed by >25%')));
});

test('skipped tests add risk', () => {
  const { score, items } = scoreRisks({
    commits: [commit('fix: x')],
    testResults: { total: 5, passed: 3, failed: 0, skipped: 2, areas: {}, source: 'json' },
  });
  assert.ok(score >= 5);
  assert.ok(items.some((i) => i.message.includes('skipped')));
});

test('next action: ship when clean', () => {
  const action = nextShipAction({ commits: [commit('feat: x')], testResults: { total: 2, passed: 2, failed: 0, skipped: 0, areas: {}, source: 'json' } }, 5);
  assert.match(action, /Ship it/);
});

test('rollback without tag falls back to last commit', () => {
  const rb = draftRollback({ commits: [commit('feat: a'), commit('fix: b')] });
  assert.match(rb, /abc|h/);
});

test('rollback with no commits', () => {
  const rb = draftRollback({ commits: [] });
  assert.match(rb, /nothing to roll back/);
});
