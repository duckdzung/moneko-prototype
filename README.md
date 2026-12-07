# Moneko

Personal finance web prototype. Vietnamese and English UI, Oat & Cocoa design, integer VND and Vietnam business dates. Web-first, cross-platform-ready; no native runtime, real authentication, ledger persistence, sync or production backend is implemented.

## Local setup

Use Node.js 22 and Yarn Classic (v1). From the repository root:

```sh
yarn install --frozen-lockfile
yarn dev:mock
```

Explicit prototype mode starts MSW and a deterministic in-memory ledger. Refresh resets sample data. No financial information should be entered. Open the URL printed by Vite. Do not expose development servers to untrusted networks.

The app starts in Vietnamese on a first visit, regardless of browser language. In either build, choose **Cài đặt → English** or **Settings → Tiếng Việt**. The browser stores only the `vi` or `en` preference for the current origin and uses it on reload, including during startup. Changing language does not persist ledger data or change VND amounts, Vietnam business dates, account/category names, or ledger commands.

```sh
yarn build
yarn build:mock
yarn preview
```

Default build excludes MSW worker; without VITE_API_ORIGIN it shows a connection/configuration error and never falls back to mock data. The mock build is explicit and overwrites dist. Use a separate output directory for concurrent builds. Real API origin must be HTTPS or loopback HTTP; real backend not delivered. UI catalog: run yarn dev and open /src/shared/ui/catalog.html (development only).

## Verification

```sh
yarn test
yarn lint
yarn lint:css
node --test scripts/foundation-boundaries.test.mjs
yarn build
# Move dist to dist-real (remove an old dist-real only if it is disposable).
yarn build:mock
npm ci --prefix tests/e2e
cd tests/e2e
npx playwright install chromium
npm test
```

On Linux CI use `npx playwright install --with-deps chromium`. Browser tests use loopback ports 4173, 4174, 4175 and 4178; yarn test first compiles their fixtures. Visual captures: from tests/e2e, `npm test -- --config=visual-baseline.config.mjs`. Compare captures against the approved archive described in docs/baseline-audit.md; do not automatically rebaseline. Test runs use synthetic data only. Full security audit: `yarn audit --json`; see docs/foundation-final-review.md for disposition and limitations.

## Engineering references

- AGENTS.md and docs/architecture.md — conventions and ADRs.
- docs/api-contract.md, docs/http-client.md, docs/http-runtime.md and docs/stack-adoption.md — API and session contracts.
- docs/design-tokens.md, docs/css-architecture.md, docs/ui-primitives.md and docs/business-ui.md — UI.
- docs/foundation-final-review.md and CHANGELOG.md — gates, evidence and milestone status.

Foundation final review is in progress; this is not production or WCAG certification.
