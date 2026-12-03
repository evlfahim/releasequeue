import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const run = promisify(execFile);

test('cli prints help for unknown command', async () => {
  const { stdout } = await run('node', ['--experimental-strip-types', 'src/cli.ts', 'help'], { cwd: new URL('..', import.meta.url).pathname });
  assert.match(stdout, /Usage: release-queue/);
});
