# DUC-23 — Foundation final review (working audit)

Status: In progress, **not a release or milestone approval**. Owner requests autonomous scoped refactors with passed Quality Gates, and explicit final milestone review before final merge. Baseline main 92dc001eff1f94595484bfa575b132d80611e98c; DUC-14..22 done. PR21 adopted owner-approved Axios 1.22.0, Zustand 5.0.3, Zod 4.6.7; PR22 added Zod form reuse and real-mode recovery UI tests. 90 unit +112 E2E +4 CSS checks passed; MSW, router (PR21) and visual reviewed. No real backend/auth/persistence/sync/native implementation.

## Starting inventory
- PrototypeApp remains 30,341 bytes: orchestration plus large transaction/detail dialogs. CategoryManagement 25,959 bytes, Recurring 17,532, History 15,659, AccountForms 14,273. Assess extraction by responsibility, not arbitrary LOC quota.
- OverviewResponsive.tsx is a 55-byte export-only wrapper. Legacy export helpers (use-mobile, lib/utils, settings/theme) require incoming-reference and non-TS/config review before removal. No dependency removals authorized merely by static audit.
- Legacy CSS bridge remains OverviewResponsive.css 44,272 bytes and CategoryManagement.css 9,093; index.css includes old generic/dark theme. CSS policy ratchet remains active; no blanket suppression or snapshot update. Review exact computed styles before removing theme or moving selectors.
- Strict app flags noImplicitAny/noUnusedLocals/noUnusedParameters false; node unused flags false; ESLint unused off. Six existing refresh warnings. Collect strict diagnostics, then fix before enabling flags.
- Playwright direct 1.56.1 is exact but transitive npm install not locked. Generate isolated lock evidence, verify graph/security and use npm ci only after reviewed.
- Default Vite JS baseline 375.16/113.98 kB raw/gzip (DUC-14); PR18 477.42/150.11; PR22 634.13/201.28; CSS 51.71/10.31 baseline, PR22 68.12/11.92. Bundle warning needs measurement/analysis, no invented quota. Preserve separate mock chunk, no production worker.
- Existing approved visual archive and 36-image comparison, existing focus/target/overflow/reduced-motion checks; broader rendered accessibility, real devices, security and reproducible tooling remain gates. No WCAG compliance claim.

## Execution
1. Read-only exact-lock dependency/source inventory, full advisory audit, strict diagnostic report and bundle evidence. Audit workflow reports advisory exit explicitly; workflow success alone is not security clearance. Review every finding, distinguish registry failure from zero findings.
2. Scoped code cleanup: fix strict diagnostics, remove verified orphan files/duplicate exports, enforce import boundaries, split remaining responsibilities. No dependency removal or material architecture change without owner approval.
3. CSS/theme retirement and accessibility/visual checks; compare all approved baseline images, review differences individually. Preserve product copy/behavior and approved design.
4. Reproducible Playwright tooling, README/AGENTS/ADR/CHANGELOG, security disposition and final exact-head QA. Stop at owner milestone review; do not merge final PR before approval.

Audit script is read-only, uses installed TypeScript parser and Yarn v1 selector graph; no added packages. Static reference/closure output is evidence, not proof of safe deletion or complete peer-aware tree. Existing QA remains independent. Report blockers and limitations.
