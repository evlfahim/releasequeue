# ReleaseQueue

Local-first release queue: turns commits, PRs, test results and screenshots into a one-page ship note with risks and rollback, ending in the next ship action.

Changelogs stop at a list of changes. ReleaseQueue groups changes by user impact, scores risks from changed files / test failures / screenshot diffs, drafts a rollback plan and ends with a concrete next ship action — and it works on any branch/range, no GitHub-only dependency.

## Monorepo layout

- `packages/core` — framework-agnostic TypeScript core (git reader, test-result parser, screenshot evidence, ship-note generator, renderers). No VS Code / DOM / CLI imports beyond the standard library.
- `packages/cli` — `release-queue` CLI (`ship`, `export`).
- `packages/web` — local web UI (Vite + vanilla TS + a tiny static server).
- `packages/vscode-extension` — VS Code extension skeleton (webview panel, imports core).

## Requirements

- Node.js >= 22 (for `node --experimental-strip-types`)
- git (for the git reader)

## Install / build / test

```sh
npm install
npm run build   # builds all workspaces (tsc + vite)
npm test        # runs node:test suites across all workspaces
npm run typecheck
```

## CLI

```sh
node packages/cli/dist/cli.js ship
# or after npm link / npm install -g:
release-queue ship
```

Options:

- `--repo <path>` — repository path (default: cwd)
- `--range <range>` — git range (default: `HEAD~10..HEAD`)
- `--tests <file>` — test results file (JSON or JUnit XML)
- `--screenshots-before <dir>` / `--screenshots-after <dir>` — screenshot dirs (default: `<repo>/screenshots/before` and `<repo>/screenshots/after`)
- `--out-dir <dir>` — output dir (default: cwd)
- `--no-write` — print only, do not write files

`release-queue ship` prints the note to stdout and writes `ship-note.md`, `ship-note.html` and `ship-note.json` to the out dir.

### Export

```sh
release-queue export --note ship-note.json --format both --out-dir ./dist
```

`release-queue export` re-renders a previously written `ship-note.json` into markdown and/or HTML (`--format md|html|both`, default `both`; `--note`, `--out-dir`). Useful for pasting into releases, PRs or chat without re-running the git scan.

## Web UI

```sh
npm run build --workspace @releasequeue/web   # build the SPA
npm run start --workspace @releasequeue/web   # serve on http://localhost:4173
```

Or during development: `npm run dev --workspace @releasequeue/web` (Vite dev server).

The single-page UI shows the one-page ship note (risk badges, changes, rollback, next action) and can:

- **Regenerate on demand** — enter a repo path, range, optional test-results file and optional screenshot dirs, then click Regenerate (served by `server.mjs` at `/api/note`). Relative paths are resolved against the repo.
- **Load CLI output** — point at a `ship-note.json` written by `release-queue ship` (served at `/api/note-file`). The path is resolved against the repo path entered in the Repo field (defaults to the server cwd).

The UI auto-loads `ship-note.json` if present. The server exits with a clear message if the port is already in use (set `PORT` to change it).

## VS Code extension

Build with:

```sh
npm run build --workspace releasequeue-vscode
```

The extension activates on the `releasequeue.showShipNote` command (Command Palette → "ReleaseQueue: Show Ship Note") and renders the ship note in a webview panel. It imports `@releasequeue/core` only — no VS Code imports in core.

Configuration (`releasequeue.*`):

- `releasequeue.range` — git range to include (default `HEAD~10..HEAD`)
- `releasequeue.testsPath` — optional path to a test-results file (JSON or JUnit XML)

The webview shows the rendered note (summary, risk score, changes, risks, rollback, next action) with a Refresh button that re-runs the generator against the current workspace folder.

To package/install locally, run `npx @vscode/vsce package` inside `packages/vscode-extension` (requires the `@vscode/vsce` tool) and install the resulting `.vsix` via "Install from VSIX…" in VS Code.

## How the core stays plugin-agnostic

`packages/core` is a plain TypeScript library:

- **No VS Code, DOM or CLI imports** — only Node standard library (`node:fs`, `node:path`) plus `simple-git`.
- **Pure functions + data in/out** — `listCommits`, `parseTestResults`, `diffScreenshotDirs`, `generateShipNote`, `renderShipNoteMarkdown`/`renderShipNoteHtml` take plain inputs and return plain objects/strings.
- **Subpath exports** — `@releasequeue/core` (note generation, rendering), `@releasequeue/core/git` and `@releasequeue/core/screenshots` let consumers import only what they need.
- **Dual ESM/CJS** — the package ships ESM with a `require` condition so CommonJS consumers (like the VS Code extension) can `require()` it.

Because of this, the same core powers the CLI, the web UI and the VS Code extension: each is a thin shell that reads config/args, calls core, and renders the result (stdout/files, DOM, webview).

## Testing

`npm test` runs `node:test` suites in every workspace (core: git parsing, risk scoring, note generation, rendering, screenshots, test-results; CLI: ship/export; web: server endpoints; extension: activation/rendering). Tests create temporary files and git repos in the OS temp folder and clean up after themselves.
