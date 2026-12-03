# ReleaseQueue

Local-first release queue: turns commits, PRs, test results and screenshots into a one-page ship note with risks and rollback, ending in the next ship action.

## Monorepo layout

- `packages/core` — framework-agnostic TypeScript core (git reader, test parser, screenshot evidence, ship-note generator). No VS Code / DOM imports.
- `packages/cli` — `release-queue` CLI (`release-queue ship`).
- `packages/web` — local web UI (Vite + vanilla TS).
- `packages/vscode-extension` — VS Code extension skeleton (webview panel, imports core).

## Requirements

- Node.js >= 22 (for `node --experimental-strip-types`)

## Install

```sh
npm install
```

## Build

```sh
npm run build
```

## Test

```sh
npm test
```

## CLI

```sh
node packages/cli/dist/cli.js ship
# or after npm link / npm install -g:
release-queue ship
```

Options: `--repo <path>`, `--range <range>` (default `HEAD~10..HEAD`), `--tests <file>` (JSON or JUnit XML), `--screenshots-before <dir>`, `--screenshots-after <dir>`, `--out-dir <dir>`, `--no-write`.

`release-queue ship` prints the note to stdout and writes `ship-note.md`, `ship-note.html` and `ship-note.json` to the out dir (default: cwd).

### Export

```sh
release-queue export --note ship-note.json --format both --out-dir ./dist
```

`release-queue export` re-renders a previously written `ship-note.json` into markdown and/or HTML (`--format md|html|both`, default `both`). Useful for pasting into releases, PRs or chat without re-running the git scan.

## Web UI

```sh
npm run build --workspace @releasequeue/web   # build the SPA
npm run start --workspace @releasequeue/web   # serve on http://localhost:4173
```

Or during development: `npm run dev --workspace @releasequeue/web` (Vite dev server).

The UI shows the one-page ship note (risk badges, changes, rollback, next action). It can:
- **Regenerate on demand** — enter a repo path, range and optional test-results file, then click Regenerate (served by `server.mjs` at `/api/note`).
- **Load CLI output** — point at a `ship-note.json` written by `release-queue ship` (served at `/api/note-file`).

`release-queue ship` now also writes `ship-note.json` next to the markdown/HTML exports.

## VS Code extension

Build with `npm run build --workspace releasequeue-vscode`. The extension activates on the `releasequeue.showShipNote` command (Command Palette → "ReleaseQueue: Show Ship Note") and renders the ship note in a webview panel. It imports `@releasequeue/core` only — no VS Code imports in core.

Configuration (`releasequeue.*`):
- `releasequeue.range` — git range to include (default `HEAD~10..HEAD`)
- `releasequeue.testsPath` — optional path to a test-results file (JSON or JUnit XML)

The webview shows the rendered note (summary, risk score, changes, risks, rollback, next action) with a Refresh button that re-runs the generator against the current workspace folder.

## Core stays plugin-agnostic

`packages/core` has no VS Code, DOM or Node-CLI-specific imports beyond the standard library; CLI, web UI and the VS Code extension all consume the same package.
