import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('extension manifest declares showShipNote command', () => {
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  const cmds = pkg.contributes.commands.map((c: { command: string }) => c.command);
  assert.ok(cmds.includes('releasequeue.showShipNote'));
});
