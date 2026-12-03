# ReleaseQueue

> A local-first CLI and web app that turns commits, PRs, test results and screenshots into a one-page ship note with risks and rollback, ending in the next ship action.

Task: ReleaseQueue: local-first release queue that turns commits, PRs, tests and screenshots into a one-page ship note with risks and rollback; better than changelogs by ending in the next ship action, later a VS Code plugin #devtools #vscode #web _(idea from Jarvis)_

## Why it is better than what exists
- changelogs that stop at a list of changes — ReleaseQueue ends with a concrete next ship action
- release-drafter's draft-notes-only output — ReleaseQueue adds risk assessment and rollback guidance
- conventional-changelog's flat history — ReleaseQueue groups by user impact and flags test/screenshot evidence
- gren's tag-based notes — ReleaseQueue works on any branch/range and is local-first, no GitHub-only dependency

## Features
- Local-first: reads git log, PR metadata and test results from the repo, no paid services required
- One-page ship note: summary, user-visible changes, risks, rollback plan, next ship action
- Risk scoring from changed files, test failures and screenshot diffs
- Rollback suggestion: previous tag/commit, feature flags, migration notes
- Screenshot evidence: attach before/after images to the note
- CLI (`release-queue ship`) and local web UI (single-page app) sharing one core
- Export to Markdown/HTML for pasting into releases, PRs or chat
- VS Code plugin later: same core wrapped as a webview panel

## Stack
TypeScript/Node (core library) + plain web UI (Vite + vanilla TS or React), no paid services; git via simple-git, tests via node:test

## Becoming a plugin
VS Code plugin: keep core logic in a framework-agnostic TypeScript package (packages/core) with no VS Code imports; the plugin (packages/vscode-extension) imports that package and renders the ship note in a webview panel, so the same core powers CLI, web UI and plugin

## Steps
- [x] 1. Scaffold monorepo (packages/core, packages/cli, packages/web, packages/vscode-extension) with npm workspaces and node:test
- [x] 2. Implement git reader in core: list commits/PRs in a range, parse conventional-commit types and changed files
- [x] 3. Add test-result parser: ingest CI/test output (JSON or JUnit XML) and summarize pass/fail per area
- [x] 4. Add screenshot evidence: scan a screenshots/ dir or PR attachments, compute simple diff flags
- [x] 5. Build ship-note generator: group changes by user impact, score risks, draft rollback and next ship action
- [x] 6. Write CLI `release-queue ship` that prints the note and writes ship-note.md/html
- [x] 7. Build local web UI: single page showing the note, risk badges, rollback and next action; load note from CLI output or regenerate on demand
- [x] 8. Add export commands: markdown and HTML one-page export
- [x] 9. Add tests for core (git parsing, risk scoring, note generation) and wire `npm test`
- [x] 10. Add VS Code extension skeleton: activate, import core, render ship note in webview
- [x] 11. Write README: how to run CLI and web UI, how to build the VS Code plugin, and how the core stays plugin-agnostic
- [x] 12. Make CLI and web server default screenshots dirs to <repo>/screenshots/before|after when flags are absent
- [x] 13. Unify ship-note.json risks/riskItems into one severity-carrying shape
- [x] 14. Add friendly CLI error messages (missing repo, bad range, missing test file) instead of raw Node/git errors
- [ ] 15. Make web server resolve note-file path relative to repo and handle EADDRINUSE gracefully
