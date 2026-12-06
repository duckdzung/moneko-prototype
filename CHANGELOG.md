# Moneko Prototype — Changelog

## Reports milestone — 2026-12-06

**Status:** Owner-approved and merged via [PR #25](https://github.com/duckdzung/moneko-prototype/pull/25) at `373728a556483eab8deb9bc83961a8321a1ce47e` (reviewed head `facfb99f5aa3eceeebca96d72f77b5871a791e7d`).

### Added
- Four Insights reports: Income & Expense, Category Breakdown, Cash Flow Trend and Balance Trend.
- Shared time/account filters, parent/child category breakdown, responsive chart interaction and transaction drill-down.
- Reports derive from the confirmed LedgerSnapshot; no duplicate data store or new runtime dependency.

### Verification
- Exact-head CI: 6/6 workflows; 274/274 checks (134 unit, 132 E2E, 5 CSS, 3 architecture boundaries).
- Rendered accessibility evidence: 114 states, zero axe violations/page errors/document overflow/undersized targets; incomplete contrast review flags and real-device limitations remain documented in `docs/reports.md`.
- Approved visual baseline: Library `/Moneko/DUC-10/visual-baseline-reports-facfb99.zip`, 102 PNG and six manifests.

### Remaining scope
- Prototype only; no production backend, durable persistence, authentication, multi-device sync or native packaging.
- No report export, custom report builder or financial forecasting in MVP.


## Recurring milestone — 2026-12-04 (target tag: v0.5.0)

**Status:** User-approved and merged into main via [PR #4](https://github.com/duckdzung/moneko-prototype/pull/4). Release tag creation is pending; tag target is the verified merge commit `c69bdef782335ad4601167e195abcbee4c6b8981`.

### Added
- Pure recurrence calendar and state engine: daily/weekly/monthly/yearly custom intervals, original calendar anchors, inclusive end, explicit past-period selection, active catch-up and automatic Ended.
- App-root in-memory scheduler (initialization, 30s interval, focus and visible return); pause/resume and edit cutoff semantics, atomic rule/ledger updates.
- Occurrence journal keyed by rule ID and original occurrence date, linked transaction history; edited/deleted transactions do not replay; rule deletion retains transactions.
- Retry notice and validation/precision guards, responsive dialogs and keyboard focus.

### Verification
- User approved review and merge. [Final CI](https://github.com/duckdzung/moneko-prototype/actions/runs/47305366554): 60/60 unit and 84/84 Chromium E2E (42 desktop, 42 mobile), build and lint passed; reviewed head `c0f9bb9f1d1fae28b16b9d4dcc00052fd27b4b49`.
- All 107 prior tests retained, 37 added; comparison to merge commit has zero file differences.
- No new dependencies. Last correction was test-only.

### Remaining scope
Prototype only: in-memory session scheduler, 5000 occurrences per rule per batch, no durable persistence, production scheduler or cross-device idempotency. Mobile emulation is not real-device certification. Production DUC-8 remains Backlog; DUC-12 In Progress. Next: Frontend Foundation (DUC-13/14), before Budgets/Reports.

## Transactions milestone — 2026-12-04 (target tag: v0.4.0)

**Status:** User-approved and merged into main via [PR #3](https://github.com/duckdzung/moneko-prototype/pull/3). Release tag creation is pending; tag target is the verified merge commit `c4e5106a302c8c645014ed92e467ddd04fb2be6f`.

### Added
- Stable transaction IDs for seeded, manual, adjustment and recurring-generated rows; preserve ID on edit, new ID on duplicate, ID-based mutations and row keys.
- Shared pure transaction validation, business date (Asia/Ho_Chi_Minh), fee-aware filters, ledger safety and identity helpers.
- Duplicate Income/Expense/Transfer from archived accounts with explicit active replacement; original remains read-only for edit/delete; no Adjustment duplicate.
- Default account from last successful manual save; Recent Categories from successful manual Create/Duplicate only, active distinct top 3 per type.
- Transaction dialog keyboard focus, focus trap, dirty confirmation and duplicate-submit protection; preserve existing design and accounting rules.

### Verification
- User approved review and merge.
- [Final CI](https://github.com/duckdzung/moneko-prototype/actions/runs/47299149100): 43/43 unit, 64/64 Chromium E2E (32 desktop, 32 mobile), build and strict lint passed; reviewed head `9e90d834a9f91454169eb5c7c6750fb26e077a7e`.
- GitHub comparison confirms zero file differences between reviewed head and merge commit; 79 existing regression tests retained, 28 new tests. No new dependencies or changes to Accounts/Categories domain helpers or visual CSS.

### Remaining scope
Prototype only: local state, no production persistence, sync, scheduler, durable idempotency or backend conflict/retry certification. DUC-7 AC-12 live Budget/Report integration deferred to DUC-9/10. Chromium mobile emulation is not real-device or cross-browser certification. DUC-7 production stays Backlog; DUC-12 overall UX stays In Progress.

## Categories milestone — 2026-12-04 (target tag: v0.3.0)

**Status:** User-approved and merged into main via [PR #2](https://github.com/duckdzung/moneko-prototype/pull/2). Release tag creation is pending; tag target is the verified merge commit `1bc798874b84eb226836ed37e5aa5d5d440362ae`.

### Added
- Categories v0.1: two-level Income/Expense trees, 48 seeded categories, create/edit, icon/color, duplicate validation, archive/restore/delete and same-type child move.
- Compact responsive toolbar and dedicated Reorder Mode; trailing drag handles, dnd kit mouse/touch sorting, keyboard pickup/commit/cancel, accessible fallback menu and Vietnamese status announcements.
- Shared category directory, active-only selection and retained archived references, live history paths, parent filtering and transfer-fee replacement remembered on successful save.
- Reference guards for recurring rules and scoped budget fixtures, immutable sibling order changes and preserved category IDs.

### Verification
- User approved visual/usability review and merge.
- [Final CI run](https://github.com/duckdzung/moneko-prototype/actions/runs/47295154206): 31/31 unit tests and 48/48 E2E (24 desktop, 24 mobile), build and strict lint passed; reviewed head `6f177b95e2175bdd53853b69414ea53d13b006be`.
- GitHub comparison shows no file differences between merge commit and reviewed head; no application dependency or business rule changes during merge.
- Existing Accounts regression passed; final post-drop timing correction was test-only.

### Remaining scope
Prototype only: mock/local state; no production persistence, sync or recurring scheduler. Live Budgets and Reports integration remains pending (DUC-9/10); scoped budget guard uses fixtures. Mobile Chromium emulation is not real-device or cross-browser certification. DUC-6 production implementation remains Backlog; DUC-12 overall UX remains In Progress.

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



## Unreleased — Foundation final-review candidate
DUC-22 adopted Axios 1.22.0/Zustand 5.0.3/Zod 4.6.7; DUC-23 strictness, reproducible QA, theme cleanup and accessibility/security candidates. No production release or milestone approval; see docs/foundation-final-review.md.
