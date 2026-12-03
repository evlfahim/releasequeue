import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { withRefreshButton, errorPage } from '../src/html.ts';

test('extension manifest declares showShipNote command', () => {
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  const cmds = pkg.contributes.commands.map((c: { command: string }) => c.command);
  assert.ok(cmds.includes('releasequeue.showShipNote'));
});

test('extension manifest declares releasequeue configuration', () => {
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  const props = pkg.contributes.configuration.properties;
  assert.ok(props['releasequeue.range']);
  assert.ok(props['releasequeue.testsPath']);
});

test('withRefreshButton injects refresh button and script', () => {
  const html = withRefreshButton('<html><body><p>hi</p></body></html>');
  assert.match(html, /id="rq-refresh"/);
  assert.match(html, /acquireVsCodeApi/);
});

test('errorPage escapes HTML', () => {
  const html = errorPage('T', '<script>alert(1)</script>');
  assert.ok(!html.includes('<script>alert'));
  assert.match(html, /&lt;script&gt;/);
});
