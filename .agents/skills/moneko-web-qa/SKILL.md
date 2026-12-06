---
name: moneko-web-qa
description: Run or select Moneko web prototype checks and record local browser, visual, or rendered accessibility evidence. Use for Moneko web QA, not backend test workflows.
---

# Verify Moneko web changes

Use [AGENTS.md](../../../AGENTS.md) for gate policy and [README.md](../../../README.md) for supported setup. Use synthetic seed data only. Do not enter real ledger data, load credentials, point at an actual API, or expose Vite to an untrusted network. Check inherited Vite environment and dotenv overrides before booting any local server; do not print their values.

## Select and run checks

- Domain, ledger, or API behavior: start with `yarn test` from the repository root (also compiles browser fixtures). Add affected browser scenarios when behavior crosses the UI or HTTP boundary.
- Build, typing, import boundaries, or CSS: from the root, use `yarn build`, `yarn lint`, `node --test scripts/foundation-boundaries.test.mjs`, and `yarn lint:css` as applicable. For the full regression sequence use [Prototype QA](../../../.github/workflows/prototype-qa.yml).
- Browser flows: exercise affected `*.spec.mjs` files on both default projects (`desktop` and `mobile`) unless the scope warrants one. For example, from `tests/e2e`, `npm test -- transactions.spec.mjs` covers both, and `npm test -- transactions.spec.mjs --project=mobile` narrows the run. Match selection to acceptance criteria and changed surfaces; list tests with `npm test -- --list`. Focused runs are not the full regression gate.
- UI/layout/interaction changes: capture applicable baseline views and exercise keyboard, focus, visible naming, overflow, and narrow/short viewports. Use rendered accessibility capture when applicable. For docs-only work, inspect doc references/syntax and explain any app checks not run; do not waive a required gate.

## Prepare a browser run

Use Node.js 22 and Yarn Classic v1. For manual mock smoke, run `yarn install --frozen-lockfile` and `yarn dev:mock --host 127.0.0.1` from the root; open Vite's printed URL and stop the server you started when finished. A refresh resets the synthetic ledger.

For any Playwright run, use an isolated checkout or coordinate exclusive use of the checkout and loopback ports. The [base config](../../../tests/e2e/playwright.config.mjs) starts its own servers and will not reuse existing ones, even for filtered cases and captures: `4173` serves prototype `dist`; `4174` serves the dev UI catalog at `/src/shared/ui/catalog.html`; `4175` serves default `dist-real`; `4178` builds and serves `dist-http-test` with a loopback API origin for test interception. If a port is busy, identify the owner and coordinate or report blocked; do not kill another task's process.

The build and test commands can replace existing output (`dist`, `dist-http-test`, `.test-build`, and Playwright reports/results). Before running, confirm these paths are absent or owned and disposable; preserve prior evidence separately. Use fresh output paths through an isolated checkout if ownership is unclear. In particular, never delete or move another run's `dist-real`, and never use an unguarded `mv dist dist-real` when `dist-real` exists.

From the repository root, after checking outputs and environment:

```sh
(
  set -e
  test ! -e dist-real && test ! -L dist-real || exit 1
  yarn install --frozen-lockfile
  yarn test
  VITE_API_ORIGIN= yarn build
  test ! -e dist/mockServiceWorker.js
  if grep -rEl 'MOCK_ACTIVATE|INTEGRITY_CHECK_REQUEST' dist/assets; then
    exit 1
  else
    grep_status=$?
    test "$grep_status" -eq 1 || exit "$grep_status"
  fi
  mv dist dist-real
  VITE_API_ORIGIN= yarn build:mock
  npm ci --prefix tests/e2e
)
```

From `tests/e2e`, run `npx playwright install chromium` (Linux CI: `npx playwright install --with-deps chromium`) and `npm test` for full browser regression. Run only after preparation succeeds. The default build has no mock fallback; the prototype build explicitly enables MSW. Do not change either mode to make tests pass.

## Capture and assess evidence

- From `tests/e2e`, `npm test -- --config=visual-baseline.config.mjs` writes `visual-baseline-results/`. Compare candidate captures against the approved archive and digest in the [baseline audit](../../../docs/baseline-audit.md); retain manifests and report differences by state and viewport. Preserve the approved reference; do not rebaseline or update snapshots. See [visual capture workflow](../../../.github/workflows/visual-baseline.yml).
- From `tests/e2e`, `npm test -- --config=foundation-accessibility.config.mjs` writes `foundation-accessibility-results/` and requires `AXE_SCRIPT` set to the absolute path of an isolated, audited `axe.min.js`. Follow the [accessibility workflow](../../../.github/workflows/accessibility-audit.yml) for tooling provenance, version, lock and audit. Do not install axe into the app or E2E manifest; if the isolated tool is unavailable, report the automated check blocked. Review violations and incomplete findings with keyboard/visual context; do not claim WCAG certification or device coverage.
- For a locked audit gate, use the [foundation audit workflow](../../../.github/workflows/foundation-audit.yml) and [final review notes](../../../docs/foundation-final-review.md). Review findings, exit statuses and completeness; an artifact or collected report alone is not clearance.
- Keep browser reports (`tests/e2e/playwright-report/`, `tests/e2e/test-results/`), traces/screenshots, comparison manifests and command logs local. Preserve needed copies under the ignored evidence path in the [plan template](../../../docs/plans/TEMPLATE.md) before reruns overwrite outputs. Record command and cwd, exact SHA/tree, versions, project/viewport, counts, status, and reasons for omissions. Inspect captures/logs for sensitive content before sharing any summary. Do not publish local evidence automatically.

Before reporting verification, reconcile each applicable check with evidence for the exact tested tree. Say what passed, failed, was blocked, or was not run. Do not mark work Done or merge with missing applicable gates or required review.
