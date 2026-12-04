# Moneko frontend architecture — proposed ADRs (DUC-14)
Status: **Proposed, not accepted**. No application/dependency changes authorized by this document.
Context: approved prototype v0.5.0 baseline, PRODUCT.md principles, DUC-13/14..23. Preserve Oat & Cocoa and approved Vietnamese UX/Business Rules.

## Target dependency direction
```
src/
  app/                 # bootstrap, providers, shell, routes
  pages/               # route-level composition when needed
  features/            # accounts, categories, transactions, recurring, overview
  domain/              # pure business entities, ledger/date/rules operations
  shared/              # UI primitives, reusable business UI, formatters, tokens
  api/                 # DTO contracts, typed HTTP client, endpoint functions
  mocks/               # dev/test HTTP handlers, seed, authoritative mock store
```
App/pages compose feature public entry points. Features may use domain, api and shared. Domain imports no React, browser globals, API or UI. API uses serializable contracts and no feature UI; mocks use domain/contract code, never UI. Shared primitives do not import features; shared business components may use domain types or supplied props, never feature internals. Do not require empty folders, index barrels or repositories for every entity. Move files only when a real migration needs them.

### ADR-01 — Modular extraction
Propose incremental feature extraction; keep existing pure utilities and transfer shared ledger validation to domain when ownership becomes clear. Prefer props and local state, small composition; no global state library or full rewrite. Alternative layer-only folders retain coupling; big-bang rewrite risks approved behavior. Route and UI state remain separate from canonical finance data.

### ADR-02 — CSS / tokens / lint
Propose CSS custom properties for semantic tokens, Tailwind 4 @theme inline for utilities, CSS Modules for complex local selectors. One reset and explicit cascade order; retain legacy CSS behind migration seams, remove only after equivalent callers moved. Semantic role (surface/text/border/status/focus) instead of color-name tokens in features. Keep current palette and breakpoints first; contrast changes require visual review. Alternative CSS-in-JS introduces runtime/tooling; all utilities can obscure complex selectors. DUC-16 introduces scoped style checks and staged TS/ESLint strictness; choose Stylelint rules after pilot (avoid blanket legacy violations). DUC-23 requires strict build/lint, no blanket any or suppression. WCAG 2.2 AA target, Moneko 44px controls; no compliance claim until audited.

### ADR-03 — Common components
Prefer native controls and existing proven behavior. Evaluate existing Radix UI for dialogs/select/menu/focus as needed; CVA only if variants repeat. Avoid importing a full styled kit or replacing all controls. Storybook: defer installation until DUC-17 has enough stable primitives and can justify a catalog vs a lightweight internal component showcase; compare accessibility and visual testing workflow. Forms: local state first, evaluate existing React Hook Form/Zod where repeated validation justifies it; domain remains authoritative. Validate locked React 19/Vite/TS compatibility in isolated spike before dependency or component-library changes.

### ADR-04 — Routing
React Router candidate for stable routes, deep links and browser back; current view state is simple and proven. Decide route map, modal handling, filter retention, draft/dirty guard, refresh/404 and hosting fallback in DUC-19 after spike and UX review. Do not assume URLs or back semantics already approved. No new router now.

### ADR-05 — API and mocking
Propose feature-neutral typed fetch wrapper + DTOs, explicit HTTP errors/abort, bounded parsing/validation at boundary. MSW candidate for intercepting real HTTP in dev/browser/Node tests; one in-memory store, pure domain commands, deterministic fixtures/reset, controlled error and latency. Alternative direct fake functions are simpler but hide HTTP failure modes. No speculative backend schema/authentication or persisted financial data. Mock worker off in production build by default; explicit preview/test opt-in only. DUC-20 contracts/store first; DUC-21 HTTP/MSW after compatibility and behavior spike. Preserve transaction IDs, occurrence key, processed markers, inclusive end, balance precision, atomic mutations.

### ADR-06 — Server state
TanStack Query candidate after HTTP boundary; compare with minimal fetch hooks using loading/error/retry/cancellation/invalidation test cases. If adopted, query cache is a read model, mock store is authoritative. Mutations invalidate dependent account/category/transaction/recurring queries together; no duplicated ledger state, no optimistic updates until consistency proven. Preserve manual recent/default changes only on successful permitted operations. Decide in DUC-22; no dependency now.

## Migration order and review gates
DUC-14 baseline/ADRs -> 15 tokens/a11y -> 16 CSS/strictness -> 17 primitives -> 18 business UI/forms -> 19 shell/routes/features -> 20 contracts/store -> 21 client/MSW -> 22 server state -> 23 final QA. DUC-9/10 after foundation. Each PR one issue, scoped diff, exact baseline and acceptance evidence, original 144 behavioral tests, visual/accessibility evidence, migration and rollback notes. Changes to approved UX/business rules, new dependencies, architecture acceptance and merge require user review. No new dependency until isolated spike. Revert individual PR for rollback; avoid force pushes and broad rewrites. Keep production feature statuses unchanged.

## Review references
Existing Linear DUC-13/14 research: https://react.dev/learn/thinking-in-react ; https://tailwindcss.com/docs/theme ; https://playwright.dev/docs/test-snapshots ; https://www.radix-ui.com/primitives/docs/overview/accessibility ; https://mswjs.io/docs/ ; https://www.w3.org/TR/WCAG22/ . These are design inputs; compatibility with exact locked versions remains unverified.
