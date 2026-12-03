import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderShipNoteMarkdown, renderShipNoteHtml, generateShipNote, type Commit } from '../src/index.ts';

function commit(subject: string, files: string[] = [], prNumber: number | null = null): Commit {
  const m = subject.match(/^([a-zA-Z]+)(?:\(([^)]+)\))?(!)?(?::)\s*(.*)$/);
  const type = m ? m[1].toLowerCase() : 'other';
  return {
    hash: 'abc123', shortHash: 'abc1234', author: 't', email: 't@t', date: '2026-01-01',
    subject, body: '', prNumber,
    conventional: { type, scope: m?.[2] ?? null, breaking: m?.[3] === '!', subject: m ? m[4].trim() : subject, raw: subject },
    files,
  };
}

test('markdown render includes all sections', () => {
  const note = generateShipNote({ commits: [commit('feat!: drop api #1', ['src/a.ts'], 1)], previousTag: 'v1.0.0', branch: 'main' });
  const md = renderShipNoteMarkdown(note);
  assert.match(md, /# Ship Note/);
  assert.match(md, /Risk score/);
  assert.match(md, /## Changes/);
  assert.match(md, /## Risks/);
  assert.match(md, /## Rollback/);
  assert.match(md, /## Next ship action/);
  assert.match(md, /v1\.0\.0/);
});

test('html render escapes and includes sections', () => {
  const note = generateShipNote({ commits: [commit('fix: <script>alert(1)</script> #2', ['a.ts'], 2)] });
  const html = renderShipNoteHtml(note);
  assert.match(html, /<!doctype html>/i);
  assert.match(html, /Risk \d+\/100/);
  assert.ok(!html.includes('<script>alert(1)</script>'));
  assert.match(html, /&lt;script&gt;/);
});

test('empty note renders gracefully', () => {
  const note = generateShipNote({ commits: [] });
  const md = renderShipNoteMarkdown(note);
  const html = renderShipNoteHtml(note);
  assert.match(md, /no commits/);
  assert.match(html, /no commits/);
});
