---
title: 'GitHub CI workflow, live E2E tests and Renovate config'
type: chore
ticket: ''
created: '2026-12-16'
status: built
baseline_revision: '70e7491710d8d4f71443d4190479889dea50e488'
route: full
route_source: auto
risk: low
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Renovate will bump dependencies, and nothing checks that the updated versions still build and work as a browser extension (no `.github/`, no CI, no E2E tests).

**Approach:** One GitHub Actions workflow runs the static checks and a small live Playwright E2E suite (Chromium, real github.com and api.github.com). A `renovate.json` automerges patch/minor updates through branches once CI is green.

## Boundaries & Constraints

**Always:** INV-1/INV-2 hold: the E2E token goes only into the extension's own settings and reaches only `api.github.com`; the test never sends non-read requests. INV-3 untouched (no extension source changes). Commit to main, no branches. README updated in the same change.

**Never:** Mocking GitHub (user accepts failures from GitHub-side changes). A PAT secret (use the built-in `GITHUB_TOKEN`). Firefox E2E. Changing extension code in `entrypoints/` or `lib/`. Adding `tests/e2e` to the vitest `include` (`pnpm test` stays `lib/`-only).

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E2E-1 | No token | Fresh browser profile, open Awesome-Hacking, click Analyze | Status bar has class `ala-error` with "Add a GitHub token to analyze." | Test fails |
| E2E-2 | Happy path | Token saved via options page, click Analyze | Bar shows "N analyzed", N ≥ threshold, unknown ≤ 20% of N, at least one popularity pill | Retry once; trace uploaded |
| E2E-3 | Toplist | After E2E-2, click Toplist | Modal table has ≥ MIN_ROWS rows linking to github.com | Same |
| MAN-1 | Built manifests | `.output/chrome-mv3` and `.output/firefox-mv3` | permissions = storage, activeTab, scripting; host_permissions = `https://api.github.com/*` only (INV-2); content script matches `https://github.com/*`; all declared icon files exist | Test fails |
| CFG-1 | Missing `GITHUB_TOKEN` | env unset | E2E fails with a clear message (no silent skip) | n/a |

</frozen-after-approval>

## Code Map

- `package.json` -- add `engines.node: "26"`, devDependency `@playwright/test` (exact version), script `test:e2e` (`wxt build -b chrome` is not enough: manifest spec needs both, so `pnpm build && playwright test`)
- `entrypoints/options/index.html` -- `#pat`, `#save`, `#status` (text "Saved") drive token entry
- `lib/page.ts` -- DOM hooks: `[data-ala="status"]` bar, `.ala-bar-title` ("N analyzed"), `[data-ala="count"].ala-unknown`, `.ala-popularity`, `[data-ala="toplist-button"]`, error text at line ~453
- `lib/button.ts` -- injected `button[data-ala="button"]` on `/owner/awesome*` repo pages
- `lib/toplist.ts` -- `[data-ala="toplist"] .ala-table tbody tr`
- `lib/manifest.test.ts` -- existing source-level manifest tests; do not duplicate, built-output check is new
- `wxt.config.ts` -- manifest source; do not change
- Playwright loads extensions only in Chromium, persistent context, `channel: 'chromium'`; extension id from the service worker URL; options at `chrome-extension://<id>/options.html`

## Tasks & Acceptance

**Execution:**
- [x] `package.json`, `pnpm-lock.yaml` -- engines, `@playwright/test`, `test:e2e` script -- Node source for CI, local runs
- [x] `playwright.config.ts` -- `testDir: tests/e2e`, 1 worker, `retries: CI ? 1 : 0`, trace `retain-on-failure`, generous timeouts -- live site
- [x] `tests/e2e/fixtures.ts` -- persistent Chromium context with the extension, `extensionId` fixture, `token` fixture that throws without `GITHUB_TOKEN`
- [x] `tests/e2e/analyze.spec.ts` -- E2E-1, E2E-2, E2E-3 against `https://github.com/Hack-with-Github/Awesome-Hacking`
- [x] `tests/e2e/manifest.spec.ts` -- MAN-1 reading both `.output/*/manifest.json`
- [x] `.github/workflows/ci.yml` -- triggers: `pull_request`, push to `main` and `renovate/**`, `workflow_dispatch`; Actions pinned to SHAs; `checks` job (frozen install, typecheck, test, build, `web-ext lint` on firefox build, both zips) and `e2e` job (build, `playwright install --with-deps chromium`, `pnpm test:e2e` with `GITHUB_TOKEN`, upload `test-results/` on failure); `permissions: contents: read`
- [x] `renovate.jsonc` -- `config:best-practices`; groups `vitest`+`happy-dom`, `wxt`+`@wxt-dev/auto-icons`; `automergeType: branch`; automerge for minor/patch/pin/digest and lockFileMaintenance; majors not automerged
- [x] `.gitignore` -- `test-results`, `playwright-report`
- [x] `README.md` -- Development: `GITHUB_TOKEN=… pnpm test:e2e`; short CI and Renovate note

**Acceptance Criteria:**
- E2E-1..3, MAN-1: the three specs pass locally with a real token and `pnpm build`.
- WHEN `pnpm typecheck` and `pnpm test` run, they still pass and ignore `tests/e2e`.
- WHEN the workflow file is parsed, the system shall have valid YAML with every `uses:` pinned to a 40-char SHA.
- WHEN `renovate-config-validator` runs on `renovate.jsonc`, it shall report no errors.

## Implementation Notes

## Plan Change Log

- 2026-12-16, user request after build: GitHub Actions updates automerge including majors, with `minimumReleaseAge: 3 days` and `internalChecksFilter: strict` (mirrors `security:minimumReleaseAgeNpm`, which covers npm only). Supersedes "majors not automerged" for the `github-actions` manager only; dependency majors still manual. `renovate.jsonc` and README updated.
- 2026-12-16, user request: `renovate.json` renamed to `renovate.jsonc` with comments documenting each decision (the frozen Intent still says `renovate.json`).

## Review Triage Log

| Finding | Verdict | Route | Evidence |
|---|---|---|---|
| Token in Playwright trace artifact | low | rejected | `fill()` value lands in `trace.zip`, but in CI the token is the built-in `GITHUB_TOKEN`, which expires at job end; the fix (write storage via the service worker, scrub traces) adds complexity. Locally traces stay on disk. |
| README layout table omits new files | low | patch | Applied: added `tests/e2e/`, `playwright.config.ts`, `ci.yml`, `renovate.jsonc` rows. |
| `serial` mode hides E2E-2/3 when E2E-1 fails | low | patch | Applied: removed `describe.configure`; each test gets its own context, so there is no dependency. |
| CFG-1 failure appears only in E2E-2/3 | false | rejected | Plan specifies the `token` fixture throwing; run without the variable fails with "GITHUB_TOKEN is not set...". |
| `uses:` SHAs unverified against tags | false | rejected | Checked via `gh api`: all four SHAs match the commented tags. |

## Design Notes

Thresholds (min analyzed N, MIN_ROWS) are set from a real run with ~30% margin, as named constants at the top of the spec. Unknown share capped at 20% so a few deleted repos never fail the build. Lock-file maintenance automerge is included because it is transitive patch/minor and would otherwise add PR noise. A push to `renovate/**` and an opened PR both trigger CI; the duplicate run is accepted.

## Verification

**Commands:**
- `pnpm typecheck && pnpm test` -- expected: pass
- `pnpm build && GITHUB_TOKEN=$(gh auth token) pnpm test:e2e` -- expected: all specs pass
- `pnpm exec web-ext lint -s .output/firefox-mv3` -- expected: no errors
- `pnpm dlx --package renovate renovate-config-validator renovate.jsonc` -- expected: valid

**Manual checks (if no CLI):**
- After pushing, the Actions run shows both jobs green; the user installs the Renovate GitHub App.
