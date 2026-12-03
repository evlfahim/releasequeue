import { readdir, stat, readFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { createHash } from 'node:crypto';

export const IMAGE_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.gif', '.webp', '.bmp', '.svg']);

export interface ScreenshotEntry {
  name: string;
  path: string;
  size: number;
  mtimeMs: number;
  hash: string;
}

export interface ScreenshotChange {
  name: string;
  sizeDelta: number;
  beforeSize: number;
  afterSize: number;
}

export interface ScreenshotDiff {
  added: ScreenshotEntry[];
  removed: ScreenshotEntry[];
  changed: ScreenshotChange[];
  unchanged: ScreenshotEntry[];
  flags: string[];
}

export function isImageFile(name: string): boolean {
  const dot = name.lastIndexOf('.');
  if (dot < 0) return false;
  return IMAGE_EXTENSIONS.has(name.slice(dot).toLowerCase());
}

export async function scanScreenshots(dir: string): Promise<ScreenshotEntry[]> {
  let names: string[];
  try {
    names = await readdir(dir);
  } catch {
    return [];
  }
  const entries: ScreenshotEntry[] = [];
  for (const name of names) {
    if (!isImageFile(name)) continue;
    const full = join(dir, name);
    try {
      const st = await stat(full);
      if (!st.isFile()) continue;
      const buf = await readFile(full);
      entries.push({
        name,
        path: full,
        size: st.size,
        mtimeMs: st.mtimeMs,
        hash: createHash('sha256').update(buf).digest('hex'),
      });
    } catch {
      // skip unreadable files
    }
  }
  return entries.sort((a, b) => a.name.localeCompare(b.name));
}

export function diffScreenshots(before: ScreenshotEntry[], after: ScreenshotEntry[]): ScreenshotDiff {
  const beforeMap = new Map(before.map((e) => [e.name, e]));
  const afterMap = new Map(after.map((e) => [e.name, e]));
  const added: ScreenshotEntry[] = [];
  const removed: ScreenshotEntry[] = [];
  const changed: ScreenshotChange[] = [];
  const unchanged: ScreenshotEntry[] = [];
  for (const [name, entry] of afterMap) {
    const prev = beforeMap.get(name);
    if (!prev) added.push(entry);
    else if (prev.hash !== entry.hash) {
      changed.push({ name, sizeDelta: entry.size - prev.size, beforeSize: prev.size, afterSize: entry.size });
    } else unchanged.push(entry);
  }
  for (const [name, entry] of beforeMap) {
    if (!afterMap.has(name)) removed.push(entry);
  }
  const flags: string[] = [];
  if (added.length > 0) flags.push(`${added.length} new screenshot${added.length === 1 ? '' : 's'}`);
  if (removed.length > 0) flags.push(`${removed.length} removed screenshot${removed.length === 1 ? '' : 's'}`);
  if (changed.length > 0) flags.push(`${changed.length} changed screenshot${changed.length === 1 ? '' : 's'}`);
  const big = changed.filter((c) => Math.abs(c.sizeDelta) > 0.25 * Math.max(c.beforeSize, 1));
  if (big.length > 0) flags.push(`${big.length} large size change${big.length === 1 ? '' : 's'} (>25%)`);
  return { added, removed, changed, unchanged, flags };
}

export async function diffScreenshotDirs(beforeDir: string, afterDir: string): Promise<ScreenshotDiff> {
  const [before, after] = await Promise.all([scanScreenshots(beforeDir), scanScreenshots(afterDir)]);
  return diffScreenshots(before, after);
}

export function summarizeScreenshotDiff(diff: ScreenshotDiff): string {
  if (diff.flags.length === 0) return 'no screenshot changes';
  return diff.flags.join('; ');
}

export function relativeScreenshotPath(dir: string, entry: ScreenshotEntry): string {
  return relative(dir, entry.path);
}
