# Moneko Prototype — Changelog

## Accounts milestone — 2026-12-04 (target tag: v0.2.0)

**Status:** User-approved and merged into main via [PR #1](https://github.com/duckdzung/moneko-prototype/pull/1). Release tag creation is pending; tag target is the verified merge commit `c34fa3700e673ada9fc08a6eb43c113f0b949cea`.

### Added
- Accounts v0.1: list and detail, VND opening/current balances, add/edit, icon/color/note, archive/restore/delete with reference guards.
- Stable account IDs and derived balances; transfer principal/fee and balance adjustment, transaction history and archived-account protections.
- Overview and History share derived income/expense summaries; recurring account guards and empty-state UX.
- Minimal account forms and pure ledger helpers; 15 unit tests and 10 browser regression scenarios across desktop and mobile Chromium.
- GitHub Actions pipeline for locked install, unit tests, production build, strict lint, Playwright and failure reports.

### Verification
- User approved visual/usability review on 2026-12-04.
- [CI Run #3](https://github.com/duckdzung/moneko-prototype/actions/runs/47269399824): 15/15 unit and 20/20 E2E, build and lint passed; reviewed head `410afe25eb66345fc374c85e9eef2e045c3a9c98`.
- Verified merged application, styles, test files and workflow blobs match reviewed head.

### Remaining scope
Prototype only: mock/local state; no production persistence, sync or recurring scheduler. Dynamic category fallback (DUC-6) and budget integration (DUC-9) remain pending. Chromium mobile emulation is not real-device or cross-browser certification. GitHub Actions runtime deprecation remains a maintenance item.

## v0.1.0 — Original prototype baseline

Baseline commit `2b1260a7a419c768cad840ce4e4903068e2e0099`, preserved. Overview, Quick Add, Transaction History and Recurring baseline.

