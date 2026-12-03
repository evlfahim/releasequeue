import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CORE_VERSION, createEmptyShipNote } from '../src/index.ts';

test('core version is set', () => {
  assert.equal(CORE_VERSION, '0.1.0');
});

test('empty ship note has required shape', () => {
  const note = createEmptyShipNote();
  assert.deepEqual(note, { summary: '', changes: [], risks: [], rollback: '', nextAction: '' });
});
