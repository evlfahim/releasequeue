import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdtemp, writeFile, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const run = promisify(execFile);
const CLI = new URL('../src/cli.ts', import.meta.url).pathname;

test('cli prints help for unknown command', async () => {
  const { stdout } = await run('node', ['--experimental-strip-types', CLI, 'help']);
  assert.match(stdout, /Usage: release-queue/);
});

test('cli ship prints note and writes files', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'rq-cli-'));
  try {
    await run('git', ['init', '-q'], { cwd: dir });
    await run('git', ['config', 'user.email', 't@t.t'], { cwd: dir });
    await run('git', ['config', 'user.name', 't'], { cwd: dir });
    await writeFile(join(dir, 'a.txt'), 'a');
    await run('git', ['add', '.'], { cwd: dir });
    await run('git', ['commit', '-qm', 'chore: init'], { cwd: dir });
    await writeFile(join(dir, 'b.txt'), 'b');
    await run('git', ['add', '.'], { cwd: dir });
    await run('git', ['commit', '-qm', 'feat: add a #1'], { cwd: dir });
    await writeFile(join(dir, 'tests.json'), JSON.stringify({ total: 2, passed: 2, failed: 0, skipped: 0 }));
    const outDir = join(dir, 'out');
    const { stdout } = await run('node', ['--experimental-strip-types', CLI, 'ship', '--repo', dir, '--range', 'HEAD~1..HEAD', '--tests', join(dir, 'tests.json'), '--out-dir', outDir]);
    assert.match(stdout, /Ship Note/);
    assert.match(stdout, /Next ship action/);
    const md = await readFile(join(outDir, 'ship-note.md'), 'utf8');
    const html = await readFile(join(outDir, 'ship-note.html'), 'utf8');
    assert.match(md, /Ship Note/);
    assert.match(html, /<!doctype html>/i);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
