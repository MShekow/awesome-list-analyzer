---
title: 'Triage the results'
type: feature
ticket: 'story-triage-the-results'
created: '2026-12-05'
status: built
baseline_revision: 'b08f8986c6c042c012bdeb82b3a941bab76f3dde'
route: full
route_source: auto
risk: medium
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context: [_bmad-output/epic-ala/arch-epic-ala/arch-epic-ala.md, _bmad-output/epic-ala/prd-epic-ala/prd-epic-ala.md, _bmad-output/epic-ala/ux-epic-ala/DESIGN.md, _bmad-output/epic-ala/ux-epic-ala/EXPERIENCE.md, _bmad-output/epic-ala/ux-epic-ala/mockups/triage.html]
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** REQ-01, REQ-18, REQ-19, REQ-20, REQ-31, INV-3, OKR-1

**Problem:** S1 shows plain text markers and a floating status box. The user cannot start a run from the page, see signals on hover, read a run summary, or hide dead entries.

**Approach:** Replace the placeholder markers with the designed pills and hover cards, add an injected Analyze button and inline summary bar, and add a dead-entry display mode applied live. Follow `EXPERIENCE.md` (screens, states, copy) and `DESIGN.md` (tokens); the mockup shows the target look.

## Boundaries & Constraints

**Always:** INV-3 add only `data-ala` nodes and `ala-` classes; hidden mode keeps every entry in the DOM. AD-3 only `background.ts` and `lib/github.ts` call `fetch`; the content script asks the background for the contributor count. AD-4 re-run removes all `data-ala` nodes and `ala-` classes first. AD-6 one contributors request per repo per page, `GET` only, PAT sent only to `api.github.com`. User-facing text never shows "ALA"; use "Awesome-List Analyzer" or "the extension". Every pill shows an icon and a word. "unknown" and "not analyzed" entries are never dimmed or hidden. Hover-card meaning lines use the run's settings snapshot values.

**Never:** Change S1 extraction, fetching, classification. Threshold and band editing, and the rest of the settings page (S3). `storage.sync`. A UI framework. Caching across runs. Telemetry.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| REQ-01 | Button shown | github.com repo page with a README | Analyze button beside the README, tooltip "Analyze repo health" | No error expected |
| REQ-01 | No README | github.com page with no README | No button | No error expected |
| REQ-01 | Button starts run | Click | Same run as the toolbar; button disabled, reads "Analyzing…" until the run ends | A second click does nothing |
| REQ-18 | Hover detail | Hover or focus a Health or popularity pill | Card: meaning line, last commit, stars, issues/PRs, release, contributors | Count fails: "unavailable" |
| REQ-18 | One request per repo | Hover several pills of one repo | One contributors request | Cached for the page |
| REQ-18 | Unknown reason | Hover an Unknown pill | Card gives the reason: not-found, network, rate-limit, or no commits | No error expected |
| REQ-18 | Not analyzed | Hover a not-analyzed pill | Card: link is not a GitHub repo | No error expected |
| REQ-19, REQ-31 | Run ends | Mixed results | Bar: total analyzed, count per class, unknown, not analyzed, duration; counts equal markers | No error expected |
| REQ-19 | Rate limit | `end` with `rateLimited` | Bar plus a separate amber line naming the rate limit | No error expected |
| REQ-20, INV-3 | Display mode | normal, dimmed, hidden | Dead entries normal, 45% opacity, not shown; DOM keeps every entry | Unknown and not-analyzed unchanged |
| REQ-20 | Live change | Options value changes after a run | Applied to the current page, no new run | No error expected |
| REQ-20 | Option control | Options page | A select for normal, dimmed, hidden saved to settings | No error expected |

</frozen-after-approval>

## Code Map

- `lib/page.ts` -- `runOnPage`, `mark`, `banner`, `clearMarks`; replace marker text and the fixed banner; keep the `data-ala` kinds `ok`, `unknown`, `not-analyzed`, `status`; keep the run guard and port protocol
- `lib/messages.ts` -- add a `contributors` request/response; `RepoResult.reason` already carries `not-found`, `network`, `rate-limit`; `settings` message already carries `deadDisplay`
- `lib/github.ts` -- add `fetchContributors(key, token, deps)`: `GET /repos/{o}/{n}/contributors?per_page=1&anon=1`, count from the `Link` header `last` page; no contributor code exists yet
- `entrypoints/background.ts` -- handle the contributors message; cache per page session; read the PAT here only
- `entrypoints/github.content.ts` -- static script on `https://github.com/*`; inject the button, re-inject on GitHub page navigation (`turbo:render`)
- `lib/extract.ts` -- `findScope` and README selectors (`article.markdown-body`, `#readme`); reuse; do not change
- `lib/classify.ts` -- reuse; do not change
- `lib/settings.ts` -- `readSettings` and `writeSettings`; `SETTINGS_KEY` in `lib/messages.ts` for `storage.onChanged`
- `entrypoints/options/index.html`, `entrypoints/options/main.ts` -- add the display-mode select
- `lib/page.test.ts` -- happy-dom tests with a mocked `wxt/browser`; update S1 tests whose expected text changes (progress text, marker text)
- `tests/fixtures/readme.html` -- reuse; add a `#readme` header variant for the button

## Tasks & Acceptance

**Execution:**
- [x] `lib/messages.ts`, `lib/github.ts`, `entrypoints/background.ts` -- contributors request, GET only, cached per page -- REQ-18, AD-6
- [x] `lib/page.ts` -- pills, hover cards with meaning lines and reasons, inline summary bar with counts and duration, state texts from `EXPERIENCE.md#state-patterns` -- REQ-16 to REQ-19, REQ-31
- [x] `lib/page.ts` -- dead-entry display classes on the closest `li` (else parent block), live via `storage.onChanged` -- REQ-20, INV-3
- [x] `entrypoints/github.content.ts` -- Analyze button with tooltip, one button, disabled while running -- REQ-01
- [x] `entrypoints/options/*` -- display-mode select -- REQ-20
- [x] `lib/page.test.ts`, `lib/github.test.ts` -- tests for every matrix row

**Acceptance Criteria:**
- REQ-19: WHEN a run ends, the bar counts shall equal the number of markers of each kind.
- REQ-31: WHEN a run ends, the bar shall show the duration in seconds with one decimal.
- INV-3: WHEN the mode is hidden, every original entry shall remain in the DOM.
- REQ-18: WHEN the user hovers a marker, the page shall make no more than one contributors request per repo.
- INV-1, INV-2: The contributors request shall be GET to `api.github.com` with the PAT sent only there.
- OKR-1: The summary bar shall show the run duration (REQ-31).

## Implementation Notes

## Plan Change Log

## Review Triage Log

- patch (medium): tip node deleted on re-run — fixed
- patch (low): not-analyzed pill lacked icon — fixed
- patch (medium): contributors cache reset per run — moved to module scope
- defer: nested-li targeting; sender check
- rejected: listener leak, bar text format, test-gap notes (low/false)

## Design Notes

- S1 already sends `reason` for unknown repos, so the Unknown hover cards need no S1 change. A health class of "unknown" from signals (no commits) gets the reason "No commits found on the default branch."
- Counts are of entries (markers), not unique repos. "analyzed" means healthy + aging + dead + unknown.
- Button placement on github.com cannot be proven by unit tests: the real README header markup is not in the fixture. Place the button in the `#readme` header when present, else as the first child of `#readme`, and check live.
- `EXPERIENCE.md` says the options control belongs to S3. The story text (REQ-20 Display setting) puts one select in S2; S3 builds the rest of the page.

## Verification

**Commands:**
- `pnpm test` -- expected: all tests pass
- `pnpm build` -- expected: Firefox and Chrome builds succeed

**Manual checks (if no CLI):**
- On `github.com/ottosulin/awesome-ai-security`: click the injected button, read the bar, hover a marker, set hidden mode, see dead entries disappear without a new run. Check the button position, light and dark themes, and keyboard focus on pills.
