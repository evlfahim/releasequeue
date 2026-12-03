import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { scanScreenshots, diffScreenshots, diffScreenshotDirs, summarizeScreenshotDiff, isImageFile } from '../src/screenshots.ts';

test('isImageFile', () => {
  assert.ok(isImageFile('a.png'));
  assert.ok(isImageFile('b.JPG'));
  assert.ok(!isImageFile('c.txt'));
  assert.ok(!isImageFile('noext'));
});

test('scanScreenshots finds images and skips others', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'rq-shots-'));
  try {
    await writeFile(join(dir, 'a.png'), Buffer.from([1, 2, 3]));
    await writeFile(join(dir, 'b.jpg'), Buffer.from([4, 5]));
    await writeFile(join(dir, 'notes.txt'), 'hi');
    const entries = await scanScreenshots(dir);
    assert.equal(entries.length, 2);
    assert.deepEqual(entries.map((e) => e.name), ['a.png', 'b.jpg']);
    assert.ok(entries[0].hash.length === 64);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('diffScreenshots detects added/removed/changed/unchanged', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'rq-shots-'));
  try {
    const before = join(dir, 'before');
    const after = join(dir, 'after');
    await mkdir(before); await mkdir(after);
    await writeFile(join(before, 'same.png'), Buffer.from([1, 2, 3]));
    await writeFile(join(before, 'changed.png'), Buffer.from([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]));
    await writeFile(join(before, 'removed.png'), Buffer.from([1]));
    await writeFile(join(after, 'same.png'), Buffer.from([1, 2, 3]));
    await writeFile(join(after, 'changed.png'), Buffer.from([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30]));
    await writeFile(join(after, 'added.png'), Buffer.from([9]));
    const diff = await diffScreenshotDirs(before, after);
    assert.deepEqual(diff.added.map((e) => e.name), ['added.png']);
    assert.deepEqual(diff.removed.map((e) => e.name), ['removed.png']);
    assert.deepEqual(diff.changed.map((c) => c.name), ['changed.png']);
    assert.deepEqual(diff.unchanged.map((e) => e.name), ['same.png']);
    assert.ok(diff.flags.some((f) => f.includes('new screenshot')));
    assert.ok(diff.flags.some((f) => f.includes('removed')));
    assert.ok(diff.flags.some((f) => f.includes('changed')));
    assert.ok(diff.flags.some((f) => f.includes('large size change')));
    assert.match(summarizeScreenshotDiff(diff), /new screenshot/);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('diffScreenshots empty dirs', () => {
  const diff = diffScreenshots([], []);
  assert.equal(summarizeScreenshotDiff(diff), 'no screenshot changes');
});
