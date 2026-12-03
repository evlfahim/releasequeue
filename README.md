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

## Web UI

```sh
npm run dev --workspace @releasequeue/web
```

## VS Code extension

Build with `npm run build --workspace releasequeue-vscode`. The extension activates on the `releasequeue.showShipNote` command and renders the ship note in a webview panel. It imports `@releasequeue/core` only — no VS Code imports in core.

## Core stays plugin-agnostic

`packages/core` has no VS Code, DOM or Node-CLI-specific imports beyond the standard library; CLI, web UI and the VS Code extension all consume the same package.
