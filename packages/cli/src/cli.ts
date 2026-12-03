#!/usr/bin/env node
import { readFile, writeFile, mkdir, access } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { simpleGit } from 'simple-git';
import {
  CORE_VERSION,
  generateShipNote,
  parseTestResults,
  renderShipNoteMarkdown,
  renderShipNoteHtml,
  type GeneratedShipNote,
} from '@releasequeue/core';
import { listCommits, getPreviousTag, getCurrentBranch } from '@releasequeue/core/git';
import { diffScreenshotDirs } from '@releasequeue/core/screenshots';

interface ShipOptions {
  repo: string;
  range: string;
  tests?: string;
  screenshotsBefore?: string;
  screenshotsAfter?: string;
  outDir: string;
  noWrite: boolean;
}

interface ExportOptions {
  note: string;
  format: 'md' | 'html' | 'both';
  outDir: string;
}

function parseArgs(argv: string[]): { cmd: string; opts: ShipOptions | ExportOptions } {
  const rest = [...argv];
  let cmd = 'help';
  if (rest.length > 0 && !rest[0].startsWith('-')) cmd = rest.shift()!;
  if (cmd === 'export') {
    const opts: ExportOptions = { note: 'ship-note.json', format: 'both', outDir: process.cwd() };
    for (let i = 0; i < rest.length; i++) {
      const a = rest[i];
      const next = () => rest[++i];
      if (a === '--note') opts.note = resolve(next()!);
      else if (a === '--format') {
        const f = next()!;
        if (f !== 'md' && f !== 'html' && f !== 'both') throw new Error(`Unknown format: ${f}`);
        opts.format = f;
      } else if (a === '--out-dir') opts.outDir = resolve(next()!);
      else if (a === '--help' || a === '-h') cmd = 'help';
      else throw new Error(`Unknown option: ${a}`);
    }
    return { cmd, opts };
  }
  const opts: ShipOptions = {
    repo: process.cwd(),
    range: 'HEAD~10..HEAD',
    outDir: process.cwd(),
    noWrite: false,
  };
  for (let i = 0; i < rest.length; i++) {
    const a = rest[i];
    const next = () => rest[++i];
    if (a === '--repo') opts.repo = resolve(next()!);
    else if (a === '--range') opts.range = next()!;
    else if (a === '--tests') opts.tests = next()!;
    else if (a === '--screenshots-before') opts.screenshotsBefore = next()!;
    else if (a === '--screenshots-after') opts.screenshotsAfter = next()!;
    else if (a === '--out-dir') opts.outDir = resolve(next()!);
    else if (a === '--no-write') opts.noWrite = true;
    else if (a === '--help' || a === '-h') cmd = 'help';
    else throw new Error(`Unknown option: ${a}`);
  }
  return { cmd, opts };
}

function printNote(note: GeneratedShipNote): void {
  console.log('# Ship Note');
  console.log(`Risk score: ${note.riskScore}/100`);
  console.log(`Summary: ${note.summary}`);
  console.log('');
  console.log('## Changes');
  for (const g of note.impactGroups) {
    console.log(`### ${g.label}`);
    for (const c of g.commits) console.log(`- [${c.conventional.type}] ${c.conventional.subject}${c.prNumber ? ` (#${c.prNumber})` : ''}`);
  }
  if (note.impactGroups.length === 0) console.log('(no commits)');
  console.log('');
  console.log('## Risks');
  if (note.risks.length === 0) console.log('- none');
  for (const i of note.risks) console.log(`- [${i.severity}] ${i.message}`);
  console.log('');
  console.log('## Rollback');
  console.log(note.rollback);
  console.log('');
  console.log('## Next ship action');
  console.log(note.nextAction);
}

class CliError extends Error {}

async function assertRepo(repo: string): Promise<void> {
  try { await access(repo); } catch {
    throw new CliError(`Repository not found: ${repo}`);
  }
  try {
    await simpleGit({ baseDir: repo }).revparse(['--is-inside-work-tree']);
  } catch {
    throw new CliError(`Not a git repository: ${repo}`);
  }
}

async function assertRange(repo: string, range: string): Promise<void> {
  try {
    const g = simpleGit({ baseDir: repo });
    const parts = range.split('..');
    await g.revparse(['--verify', parts[0].trim()]);
    if (parts.length === 2) await g.revparse(['--verify', parts[1].trim()]);
  } catch {
    throw new CliError(`Invalid git range: "${range}". Check the range (e.g. HEAD~10..HEAD) and that the refs exist.`);
  }
}

async function runShip(opts: ShipOptions): Promise<void> {
  await assertRepo(opts.repo);
  await assertRange(opts.repo, opts.range);
  if (opts.tests) {
    try { await access(opts.tests); } catch {
      throw new CliError(`Test results file not found: ${opts.tests}`);
    }
  }
  const [commits, previousTag, branch] = await Promise.all([
    listCommits(opts.repo, opts.range),
    getPreviousTag(opts.repo),
    getCurrentBranch(opts.repo).catch(() => 'unknown'),
  ]);

  let testResults = null;
  if (opts.tests) {
    const raw = await readFile(opts.tests, 'utf8');
    try {
      testResults = parseTestResults(raw);
    } catch (e) {
      throw new CliError(`Could not parse test results file ${opts.tests}: ${e instanceof Error ? e.message : String(e)}`);
    }
  }

  const screenshotDiff = await diffScreenshotDirs(
    opts.screenshotsBefore ?? join(opts.repo, 'screenshots', 'before'),
    opts.screenshotsAfter ?? join(opts.repo, 'screenshots', 'after'),
  );

  const note = generateShipNote({
    commits,
    testResults,
    screenshotDiff,
    previousTag,
    branch,
    range: opts.range,
  });

  printNote(note);

  if (!opts.noWrite) {
    await mkdir(opts.outDir, { recursive: true });
    const mdPath = join(opts.outDir, 'ship-note.md');
    const htmlPath = join(opts.outDir, 'ship-note.html');
    await writeFile(mdPath, renderShipNoteMarkdown(note));
    await writeFile(htmlPath, renderShipNoteHtml(note));
    await writeFile(join(opts.outDir, 'ship-note.json'), JSON.stringify(note, null, 2));
    console.log(`\nWrote ${mdPath}`);
    console.log(`Wrote ${htmlPath}`);
    console.log(`Wrote ${join(opts.outDir, 'ship-note.json')}`);
  }
}

async function runExport(opts: ExportOptions): Promise<void> {
  try { await access(opts.note); } catch {
    throw new CliError(`Note file not found: ${opts.note}. Run 'release-queue ship' first or pass --note.`);
  }
  const raw = await readFile(opts.note, 'utf8');
  let note: GeneratedShipNote;
  try {
    note = JSON.parse(raw) as GeneratedShipNote;
  } catch {
    throw new CliError(`Note file ${opts.note} is not valid JSON.`);
  }
  await mkdir(opts.outDir, { recursive: true });
  if (opts.format === 'md' || opts.format === 'both') {
    const mdPath = join(opts.outDir, 'ship-note.md');
    await writeFile(mdPath, renderShipNoteMarkdown(note));
    console.log(`Wrote ${mdPath}`);
  }
  if (opts.format === 'html' || opts.format === 'both') {
    const htmlPath = join(opts.outDir, 'ship-note.html');
    await writeFile(htmlPath, renderShipNoteHtml(note));
    console.log(`Wrote ${htmlPath}`);
  }
}

async function main(): Promise<void> {
  const { cmd, opts } = parseArgs(process.argv.slice(2));
  if (cmd === 'ship') {
    await runShip(opts as ShipOptions);
  } else if (cmd === 'export') {
    await runExport(opts as ExportOptions);
  } else if (cmd === '--version' || cmd === '-v') {
    console.log(CORE_VERSION);
  } else if (cmd === 'help') {
    console.log(`Usage: release-queue <ship|export|--version>

release-queue export [options]
  --note <file>             Path to ship-note.json (default: ship-note.json)
  --format <md|html|both>   Export format (default: both)
  --out-dir <dir>           Output dir (default: cwd)

release-queue ship [options]
  --repo <path>              Repository path (default: cwd)
  --range <range>            Git range (default: HEAD~10..HEAD)
  --tests <file>             Test results file (JSON or JUnit XML)
  --screenshots-before <dir> Before screenshots dir (default: <repo>/screenshots/before)
  --screenshots-after <dir>  After screenshots dir (default: <repo>/screenshots/after)
  --out-dir <dir>            Output dir for ship-note.md/html (default: cwd)
  --no-write                 Print only, do not write files`);
  } else {
    console.error(`Unknown command: ${cmd}`);
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(`release-queue: ${err instanceof Error ? err.message : String(err)}`);
  process.exitCode = 1;
});
