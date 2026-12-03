# ReleaseQueue

**Local-first release queue: turns commits, PRs, test results and screenshots into a one-page ship note with risks and rollback — ending in the next ship action.**

![Desktop view](docs/screenshots/desktop.png)

![Mobile view](docs/screenshots/mobile.png)

ReleaseQueue reads your git history, test results and screenshot evidence and generates a single-page ship note: a summary, user-visible changes grouped by impact, a risk score, a rollback plan and a concrete next ship action. No paid services, no GitHub-only dependency — it works on any branch/range, fully local.

## Why it is better than the alternatives

| Tool | What it gives you | Where ReleaseQueue wins |
| --- | --- | --- |
| Changelogs (conventional-changelog) | Flat list of changes | Groups changes by user impact and flags test/screenshot evidence |
| release-drafter | Draft notes from PRs | Adds risk assessment and rollback guidance |
| gren | Tag-based notes | Works on any branch/range, local-first, no GitHub-only dependency |
| Changelogs in general | Stop at a list of changes | Ends with a concrete next ship action |

## Features

- **Local-first** — reads git log, PR metadata and test results from the repo; no paid services required
- **One-page ship note** — summary, user-visible changes, risks, rollback plan, next ship action
- **Risk scoring** — from changed files, test failures and screenshot diffs
- **Rollback suggestion** — previous tag/commit, feature flags, migration notes
- **Screenshot evidence** — attach before/after images to the note
- **CLI + local web UI** — `release-queue ship` and a single-page app sharing one core
- **Export** — Markdown/HTML for pasting into releases, PRs or chat
- **VS Code plugin** — same core wrapped as a webview panel

## Install

Requires Node.js >= 22 and git.

```sh
git clone <repo-url> && cd releasequeue
npm install
npm run build
```

## Run

### CLI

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

`release-queue ship` prints the note to stdout and writes `ship-note.md`, `ship-note.html` and `ship-note.json`.

### Export

```sh
release-queue export --note ship-note.json --format both --out-dir ./dist
```

Re-renders a previously written `ship-note.json` into Markdown and/or HTML (`--format md|html|both`).

### Web UI

```sh
npm run build --workspace @releasequeue/web
npm run start --workspace @releasequeue/web   # http://localhost:4173
```

The single-page UI shows the ship note (risk badges, changes, rollback, next action) and can regenerate on demand or load a `ship-note.json` written by the CLI.

## Tests

```sh
npm test
```

Runs `node:test` suites across all workspaces (core: git parsing, risk scoring, note generation, rendering, screenshots, test-results; CLI: ship/export; web: server endpoints; extension: activation/rendering). Tests create temporary files and git repos in the OS temp folder and clean up after themselves.

## VS Code plugin

The extension (`packages/vscode-extension`) activates on the `releasequeue.showShipNote` command (Command Palette → "ReleaseQueue: Show Ship Note") and renders the ship note in a webview panel. It imports `@releasequeue/core` only — no VS Code imports in core.

```sh
npm run build --workspace releasequeue-vscode
```

To package locally, run `npx @vscode/vsce package` inside `packages/vscode-extension` and install the resulting `.vsix` via "Install from VSIX…" in VS Code.

## How the core stays plugin-agnostic

`packages/core` is a plain TypeScript library:

- **No VS Code, DOM or CLI imports** — only Node standard library plus `simple-git`
- **Pure functions + data in/out** — `listCommits`, `parseTestResults`, `diffScreenshotDirs`, `generateShipNote`, `renderShipNoteMarkdown`/`renderShipNoteHtml` take plain inputs and return plain objects/strings
- **Subpath exports** — `@releasequeue/core`, `@releasequeue/core/git` and `@releasequeue/core/screenshots`
- **Dual ESM/CJS** — ships ESM with a `require` condition for CommonJS consumers

Because of this, the same core powers the CLI, the web UI and the VS Code extension: each is a thin shell that reads config/args, calls core, and renders the result.

## Monorepo layout

- `packages/core` — framework-agnostic TypeScript core
- `packages/cli` — `release-queue` CLI (`ship`, `export`)
- `packages/web` — local web UI (Vite + vanilla TS + a tiny static server)
- `packages/vscode-extension` — VS Code extension skeleton
