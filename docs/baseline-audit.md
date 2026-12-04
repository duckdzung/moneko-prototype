# Frontend baseline audit — DUC-14
Status: draft for review · 2026-12-04

## Evidence and scope
Product direction: PRODUCT.md v0.2 (Project Sources); approved detailed rules and Oat & Cocoa in Linear DUC-5/6/7/8/12. Do not treat the older product discovery document as superseding approved detailed rules.
- Reviewed QA head: c0f9bb9f1d1fae28b16b9d4dcc00052fd27b4b49.
- User-approved PR #4 merged at c69bdef782335ad4601167e195abcbee4c6b8981; intended v0.5.0 tag target. Tag lookup returned 404; connector cannot create tags. Do not claim a tag exists.
- Refactor base: 8c1876558979faccb84bcfef074df39b46c6ea8d. GitHub comparison to QA head shows only CHANGELOG.md changed.
- CI: https://github.com/duckdzung/moneko-prototype/actions/runs/47305366554 ; job 144946883496 logs verified 60 unit + 84 Chromium E2E passed, build/lint passed. 42 browser cases x desktop/mobile. This is inherited evidence, not a fresh run.
- Build log: Vite 2.54 s; HTML 0.40/0.28 kB (minified/gzip), CSS 51.71/10.31, JS 375.16/113.98. Total 427.27/124.57 kB; not a performance budget or a new benchmark.
- Node 22, Ubuntu 24.04 CI; Playwright 1.56.1, Chromium 141.0.7390.37 build 1194; Vietnam timezone.
- main branch reports unprotected; existing CI triggers PR and manual dispatch, not push. Recommend a required regression check after approval.

## Complete src inventory and static import map
All 18 files at base inspected. Relative dependencies below; no runtime graph claims from static inspection.
| File (under src/) | Responsibility / direct dependencies |
| --- | --- |
| main.tsx | Bootstrap, StrictMode, App, index.css, framer-motion preview skip flag, forced light, global broken-image handler |
| App.tsx | OverviewResponsive, settings/types; applies light class during render |
| index.css | Tailwind 4, tailwindcss-animate, remote Nunito Sans, exported theme/reset |
| components/generated/OverviewResponsive.tsx | 1,283 lines; React/lucide, own CSS, AccountForms, account-utils, CategoryManagement, category-utils/directory, transaction-utils, recurring-utils; shell, seeds, forms, selectors, local state, scheduler, view switching |
| components/generated/OverviewResponsive.css | 35,326 bytes; 163 six-digit hex occurrences, 3 !important; scoped root but broad descendants and repeated variants |
| components/accounts/AccountForms.tsx | 191 lines; React/lucide/account-utils; dialogs and forms |
| components/accounts/account-utils.ts | 86 lines; pure account/ledger helpers; no imports |
| components/categories/CategoryManagement.tsx | 238 lines; React/lucide/dnd-kit core/sortable/modifiers, category-directory/utils, own CSS |
| components/categories/CategoryManagement.css | 7,711 bytes; 8 six-digit hex occurrences, 2 !important |
| components/categories/category-directory.ts | 26 lines; React/lucide/category-utils; derived directory/context and icons |
| components/categories/category-utils.ts | 158 lines; pure categories, no imports |
| components/transactions/transaction-utils.ts | 79 lines; account-utils and category-utils; dates, validation/filtering, preferences |
| components/recurring/recurring-utils.ts | 181 lines; transaction-utils, account-utils, category-utils; recurrence and atomic ledger operations |
| hooks/use-mobile.ts | React matchMedia helper (768px); no inbound import observed |
| lib/utils.ts | clsx/tailwind-merge, light-mode helpers; no inbound import observed |
| settings/theme.ts | settings/types, injected theme/container placeholders; no inbound import observed |
| settings/types.d.ts | Theme/Container types |
| vite-env.d.ts | Vite ambient type reference |

Current dependency chain: main -> App -> Overview -> feature components/helpers; recurring -> transaction -> account/category; category-directory -> category-utils. No static cycle identified. Move coupled domain operations as a coherent domain, not by creating circular feature imports. History rows embed icon components; map to serializable icon keys at the API boundary. Preserve IDs, integer VND guards, Vietnam business dates, recurrence cursor/journal and atomicity, default/recent preferences and archive guards.

## Dependencies and lockfile
Yarn v1 lockfile: 480 version-resolution blocks (not 480 unique packages). 31 declared runtime and 16 dev dependencies. Locked React/DOM 19.0.0, Vite 6.2.0, Tailwind 4.0.9, TS 5.7.3, ESLint 9.21.0, dnd-kit core 6.3.1/modifiers 9.0.0/sortable 10.0.0, lucide 0.542.0, framer-motion 12.4.10, Radix umbrella 1.4.3, CVA 0.7.1, react-hook-form 7.62.0, Zod 4.1.5.
- Reachable source/config imports: react, react-dom, lucide-react, dnd-kit core/modifiers/sortable, framer-motion, tailwindcss-animate (CSS). Tooling Tailwind/Vite, compiler/lint, types, Prettier.
- Unreferenced helper imports: clsx and tailwind-merge (lib/utils); retain pending shared UI pilot.
- No direct src/config import observed for headless-tree/core/react, hookform/resolvers, react-three/drei/fiber, CVA, cmdk, date-fns, embla-carousel-react, input-otp, next-themes, radix-ui, react-day-picker, react-hook-form, react-resizable-panels, recharts, sonner, three, uuid, vaul, zod. tw-animate-css not referenced in current CSS. These are removal/evaluation candidates, not a verified unused transitive list. Lockfile resolutions do not prove bundled size. Use yarn why, lock diff and build before pruning; no removal in DUC-14.
- CI warns unmet @types/three peers from drei, punycode/url.parse deprecations and Node 20 action runtime deprecation. No vulnerability scan performed; warnings are not vulnerability findings.
- Isolated Playwright package has exact direct version but no lockfile; npm install --no-package-lock in CI. Pin transitive test tooling and exact runner metadata before treating snapshots as reproducible across machines.

## Risk register
| Risk | Mitigation / issue |
| --- | --- |
| CSS cascade, responsive and font drift | DUC-15/16: capture baseline before changes; semantic tokens preserve values; scoped migration; explicit visual approval |
| Focus, dialogs, drag and keyboard regressions | DUC-17/18: role-based regression, focus restoration, 44px Moneko target, accessibility checks |
| Navigation resets local drafts/filters | DUC-19: preserve current state lifetime; approve URL/back/deep-link semantics before routing change |
| Split ledger, duplicate recurring rows or stale balances | DUC-20/21/22: single authoritative mock store, atomic mutation, stable occurrence IDs, controlled errors, cache invalidation; no parallel sources of truth |
| Strictness and dependency churn | DUC-16/23: incrementally enforce lint/types, no any/suppressions as blanket fix; prune with evidence |
| Prototype mistaken for production | Mocks disabled in production build by default; no real finance data/credentials; persistence/auth/sync/server scheduler deferred |
| Baseline tag and evidence retention | Exact immutable SHA now; tag creation pending. CI artifacts expire; retain approved snapshots and manifest in repo or durable evidence store after review |

## Visual baseline protocol
Capture current seed and fixed date 2026-12-04, Asia/Ho_Chi_Minh; widths 320, 390, 768, 1024, 1440 and short viewport 390x480. Use Chromium pinned by Playwright, device scale 1, no animation, stable locale, fresh context, exact font readiness and record font content digests. Capture Overview, Accounts, transaction history/quick add, Recurring and Categories. Browser/OS/font metadata must accompany results; verify repeatability before adopting snapshots. Additional dialogs, error/empty/archive/reorder states and keyboard/contrast checks are required before affected migration PRs. Do not blanket-update snapshots. Baseline screenshots require user review; no visual parity or accessibility claim yet.

Capture harness and separate CI workflow are proposed in this draft. Existing 144 behavioral tests remain untouched; fresh regression and visual capture are pending. DUC-14 stays In Progress until capture, repeatability, full transitive dependency assessment, ADR review and PR merge are verified.
