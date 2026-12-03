import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('web index.html references main.ts', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /\/src\/main\.ts/);
});

test('web main.ts renders note sections', () => {
  const src = readFileSync(new URL('../src/main.ts', import.meta.url), 'utf8');
  for (const section of ['Risk', 'Changes', 'Risks', 'Rollback', 'Next ship action']) {
    assert.match(src, new RegExp(section));
  }
});

test('web server exposes /api/note and /api/note-file', () => {
  const src = readFileSync(new URL('../server.mjs', import.meta.url), 'utf8');
  assert.match(src, /\/api\/note/);
  assert.match(src, /\/api\/note-file/);
});
