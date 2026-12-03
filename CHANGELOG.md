# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2026-12-03

### Added

- Local-first git reader: list commits/PRs in a range, parse conventional-commit types and changed files
- Test-result parser: ingest CI/test output (JSON or JUnit XML) and summarize pass/fail per area
- Screenshot evidence: scan a screenshots/ dir or PR attachments, compute simple diff flags
- Ship-note generator: group changes by user impact, score risks, draft rollback and next ship action
- CLI `release-queue ship` (prints the note and writes `ship-note.md`/`.html`/`.json`) and `release-queue export` (Markdown/HTML re-render)
- Local web UI: single page showing the note, risk badges, rollback and next action; regenerate on demand or load CLI output
- VS Code extension skeleton: activates on `releasequeue.showShipNote`, renders the ship note in a webview panel
- Friendly CLI error messages (missing repo, bad range, missing test file, missing note file)
- Unified severity-carrying `risks` shape in `ship-note.json`
- Default screenshot dirs (`<repo>/screenshots/before|after`) when flags are absent
- Web server resolves note-file paths relative to the repo and handles EADDRINUSE gracefully
