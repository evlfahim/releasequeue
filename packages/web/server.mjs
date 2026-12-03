// Local server for the ReleaseQueue web UI.
// Serves the built app and a /api/note endpoint that regenerates the ship note
// from a git repo using @releasequeue/core (no paid services).
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, resolve, extname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { generateShipNote, parseTestResults, CORE_VERSION } from '@releasequeue/core';
import { listCommits, getPreviousTag, getCurrentBranch } from '@releasequeue/core/git';
import { diffScreenshotDirs } from '@releasequeue/core/screenshots';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const DIST = join(__dirname, 'dist');
const PORT = Number(process.env.PORT || 4173);

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png' };

async function serveStatic(res, pathname) {
  const rel = pathname === '/' ? '/index.html' : pathname;
  const file = normalize(join(DIST, rel));
  if (!file.startsWith(DIST)) { res.writeHead(403); res.end('Forbidden'); return; }
  try {
    const data = await readFile(file);
    res.writeHead(200, { 'Content-Type': MIME[extname(file)] ?? 'application/octet-stream' });
    res.end(data);
  } catch {
    res.writeHead(404); res.end('Not found');
  }
}

async function handleApiNote(url, res) {
  const q = url.searchParams;
  const repo = resolve(q.get('repo') || process.cwd());
  const range = q.get('range') || 'HEAD~10..HEAD';
  const tests = q.get('tests');
  const before = q.get('screenshots-before');
  const after = q.get('screenshots-after');
  try {
    const [commits, previousTag, branch] = await Promise.all([
      listCommits(repo, range),
      getPreviousTag(repo),
      getCurrentBranch(repo).catch(() => 'unknown'),
    ]);
    let testResults = null;
    if (tests) testResults = parseTestResults(await readFile(resolve(repo, tests), 'utf8'));
    const screenshotDiff = await diffScreenshotDirs(
      before ? resolve(repo, before) : join(repo, 'screenshots', 'before'),
      after ? resolve(repo, after) : join(repo, 'screenshots', 'after'),
    );
    const note = generateShipNote({ commits, testResults, screenshotDiff, previousTag, branch, range });
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(note));
  } catch (err) {
    res.writeHead(400, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: err instanceof Error ? err.message : String(err) }));
  }
}

async function handleApiNoteFile(url, res) {
  const path = url.searchParams.get('path');
  if (!path) { res.writeHead(400, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ error: 'missing path' })); return; }
  const repo = resolve(url.searchParams.get('repo') || process.cwd());
  try {
    const raw = await readFile(resolve(repo, path), 'utf8');
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(raw);
  } catch (err) {
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: err instanceof Error ? err.message : String(err) }));
  }
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`);
  if (url.pathname === '/api/note') return handleApiNote(url, res);
  if (url.pathname === '/api/note-file') return handleApiNoteFile(url, res);
  if (url.pathname === '/api/health') { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ ok: true, core: CORE_VERSION })); return; }
  return serveStatic(res, url.pathname);
});

server.on('error', (err) => {
  if (err && err.code === 'EADDRINUSE') {
    console.error(`ReleaseQueue web UI: port ${PORT} is already in use. Set PORT=<port> to use a different port.`);
    process.exit(1);
  }
  throw err;
});

server.listen(PORT, () => {
  console.log(`ReleaseQueue web UI on http://localhost:${PORT}`);
});
