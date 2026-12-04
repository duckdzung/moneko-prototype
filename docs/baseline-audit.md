# Frontend baseline audit — DUC-14
Status: user-approved audit and visual baseline · 2026-12-04; final PR CI/merge pending

## Evidence and scope
Product direction: PRODUCT.md v0.3 (Project Sources; Web-first, Cross-platform-ready; ADR-07 accepted strategy, runtime deferred); approved detailed rules and Oat & Cocoa in Linear DUC-5/6/7/8/12. Do not treat the older product discovery document as superseding approved detailed rules.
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
Capture current seed and fixed date 2026-12-04, Asia/Ho_Chi_Minh; widths 320, 390, 768, 1024, 1440 and short viewport 390x480. Use Chromium pinned by Playwright, device scale 1, no animation, stable locale, fresh context, exact font readiness and record font content digests. Capture Overview, Accounts, transaction history/quick add, Recurring and Categories. Browser/OS/font metadata must accompany results; verify repeatability before adopting snapshots. Additional dialogs, error/empty/archive/reorder states and keyboard/contrast checks are required before affected migration PRs. Do not blanket-update snapshots. Baseline screenshots approved 2026-12-04; no strict pixel parity or accessibility claim.

Capture harness and separate CI workflow have run successfully; see evidence below. Existing behavioral tests remain untouched. User accepted ADR-01..07 directions and screenshots; durable snapshot stored as documented below. DUC-14 remains In Progress until final PR verification and merge.


## Verification checkpoint — 2026-12-04
PR #5 head d1181e3d5c59b4cd8fe847d71362d46daca1cc54, tested PR merge SHA 62d4e0a70be195eb0315fc65f8c349627a4d8d0d. Main remains 8c1876558979faccb84bcfef074df39b46c6ea8d. Behavioral QA run https://github.com/duckdzung/moneko-prototype/actions/runs/47311561946 job 144968020557: 60/60 unit, 84/84 E2E, build/lint success. Earlier run 47310957508 was cancelled during browser regression; do not count it as passing.
Build: JS 375.16/113.98 kB, CSS 51.78/10.33 kB, HTML 0.40/0.28 kB. Vite build 3.22 s. CSS +0.07 kB relative to original QA baseline despite unchanged src/ and package/lockfile. Hypothesis: Tailwind automatic source discovery may scan new docs/test files; verify via isolated diff and explicitly scoped source detection compatible with locked Tailwind 4.0.9 during DUC-16. No source or CSS change in audit. Do not infer bundle identity from size alone. Reference: https://tailwindcss.com/docs/detecting-classes-in-source-files.
Visual CI first https://github.com/duckdzung/moneko-prototype/actions/runs/47310957794 artifact 15827693395 and second https://github.com/duckdzung/moneko-prototype/actions/runs/47311561896 artifact 15829625449 both 6/6 pass, each 36 PNGs + 6 manifests. First tested merge SHA dcec49f6cb92b03cca36b3464282f3ca737e8730; second SHA above. Both artifact ZIPs downloaded, compared decoded RGB images by exact pixel equality: 34/36 identical; recurring 1440x900 differs at 2 of 1,296,000 pixels (0.0001543%, max RGB-channel delta 24), categories 320x844 differs at 41 of 270,080 pixels (0.0151807%, max delta 17). Six corresponding manifests equal excluding merge SHA (Node v22.23.5, Chromium 141.0.7390.37, locale vi-VN, Asia/Ho_Chi_Minh, fixed instant 2026-12-03T17:30:00Z, scale 1, same font URLs and SHA-256 digests). Near-repeatable, not pixel-perfect; do not automatically accept unrelated future diffs. Investigate tiny rendering variance before enforcing exact thresholds; require human review of changed screenshots. Preview inspected desktop/mobile/short viewport; short Quick Add extends below fold, verify scroll/keyboard reachability when migrating forms. Native date input appears MM/DD/YYYY in current Chromium despite vi-VN context; record existing display inconsistency for DUC-18 review, not a business-date change.
Original CI artifact expires 2026-12-11; exact approved archive retained in Library (see below). Archive SHA-256 dc97139934d28a587de38d07f7d915f85f8b3e3ac1fa0531954c7cfbddc13b45 (GitHub-reported digest). No binary screenshots committed; approved archive stored in Library to avoid repository binary growth. No WCAG compliance or native readiness claim.

## Transitive dependency graph assessment
At exact refactor base, parse Yarn v1 lockfile selector blocks and traverse exact selectors from package.json, including dependencies and optionalDependencies, excluding peer-only relationships and separate npm Playwright install. All 480 resolution blocks reachable from declared roots; zero unresolved edges. 480 distinct name@version pairs (not necessarily 480 package names); runtime closure 234, dev closure 254, overlap 8. Eight directly imported/referenced runtime roots have lockfile closure 14; remaining 23 runtime roots (including two helper-only imports) have closure 222, of which 212 resolutions are not reachable from those eight roots or dev roots. This is static declared-graph evidence, not installed tree/bundle measurement or proof of safe removal: peer dependencies, optional platform packages, CSS plugin behavior, dynamic imports, and future component choices need review. Example inclusive closure sizes: Radix 75, drei 54, recharts 42, cmdk 27, vaul 26; overlap means these numbers must not be summed. Evaluate unused export packages in DUC-23 (or earlier isolated scoped cleanup if required); retain dnd-kit behavior, review framer-motion preview hook before removal. Security advisory scan and reproducible isolated Playwright lock remain quality tasks, not completed in this audit.

## Review gate
User approved ADR-01..06 directions and the visual baseline on 2026-12-04; ADR-07 previously accepted. Library/runtime choices still require compatibility evidence and separate review; no blanket tolerance or snapshot update. Recheck CI at final PR head before merge or DUC-15.

## Approved visual archive and final verification gate
- Archive: visual-baseline-v0.5.0-d1181e3.zip, personal ChatGPT Library path /Moneko/DUC-14/visual-baseline-v0.5.0-d1181e3.zip; Library ID libfile_7cd59009f9288191b91bf04e850f9cb8. User can retrieve from Library; not a repository binary or public URL. Library copy is independent of CI artifact retention. Exact source archive: artifact 15829625449, run 47311561896; 1,935,710 bytes, SHA-256 dc97139934d28a587de38d07f7d915f85f8b3e3ac1fa0531954c7cfbddc13b45, verified ZIP CRCs; 36 PNGs and six manifests. Upload succeeded and Library listing verified name and size. Preserve exact file; retrieve and verify digest before comparing future captures. No blanket screenshot acceptance threshold.
- Additional checkpoint on PR head 635a9be77d88cd5e04adb5afee96a2eb1c11dbbe, tested merge b1da39ca2536b1ef3cb387aa250b8b40f4031250: https://github.com/duckdzung/moneko-prototype/actions/runs/47313128165 (job 144973276685), 60/60 unit and 84/84 E2E, build/lint success; JS/CSS filenames and sizes match prior checkpoint (build 2.31 s). https://github.com/duckdzung/moneko-prototype/actions/runs/47313128151 (job 144973276018), 6/6 captures, artifact 15829803502. This third capture has not been independently pixel-compared; the approved archive remains the second capture. Final approval commit requires fresh CI; no runtime source or dependency changes.
- v0.5.0 tag still unavailable through connector; immutable baseline SHA c69bdef782335ad4601167e195abcbee4c6b8981 is authoritative. Tag can be created separately after verifying the target. No release/tag claim. Security advisory scan and reproducible Playwright tooling lock remain DUC-23 quality tasks; no security certification or platform certification in DUC-14. Additional dialog/accessibility states must be captured before affected migration PRs.
