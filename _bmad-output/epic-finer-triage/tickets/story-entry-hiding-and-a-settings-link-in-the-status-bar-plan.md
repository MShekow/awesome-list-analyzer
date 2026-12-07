---
title: 'Entry hiding and a Settings link in the status bar'
type: feature
ticket: 2
created: '2026-12-07'
status: built
baseline_revision: '0a7cfc9e8fb9ae4ed0705d13d3fc8de7f12116bb'
route: full
route_source: auto
risk: medium
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context: [lib/messages.ts, lib/page.ts, entrypoints/options/main.ts, entrypoints/options/index.html, entrypoints/background.ts, _bmad-output/.archive/epic-ala/ux-epic-ala/DESIGN.md]
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** REQ-15, REQ-16, REQ-17, REQ-18, REQ-19, REQ-20, REQ-21, REQ-22, REQ-23, REQ-24, INV-3

**Problem:** Settings can only dim or hide dead entries, so the user cannot filter an awesome-list by popularity, by Aging health, or by links that were not analyzed, and the page offers no way to reach Settings.

**Approach:** Replace `deadDisplay` with three entry-hiding rules (health, popularity, not analyzed) resolved by a pure function, strongest wins, applied through CSS classes and re-applied live on settings change. Add a "Settings" link to the status bar in every state.

## Boundaries & Constraints

**Always:** INV-3: hiding uses CSS classes only; every entry stays in the DOM. The status-bar link sends the existing `open-settings` runtime message; the content script never calls GitHub. Summary-bar counts keep counting hidden entries. Popularity picker offers ★ to ★★★★ only. Defaults: all three choices show, health starts from Aging, popularity up to ★.

**Never:** Change classification thresholds or badges from story 1. Change the error bar's existing "Open settings" link (no second link there). Migrate a stored `deadDisplay` (never released).

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| REQ-17 | Health from Aging | Mode hide; Healthy, Aging, Dead entries | Aging and Dead hidden; Healthy shown | No error expected |
| REQ-17 | Health from Dead | Mode dim; Aging, Dead entries | Dead dimmed; Aging shown | No error expected |
| REQ-19 | Popularity up to ★★ | Mode dim; levels 1, 2, 3 | 1 and 2 dimmed; 3 shown | No error expected |
| REQ-20 | Not analyzed | Mode hide; non-repo link, repo with health unknown, fetch-failed repo | All three hidden | No error expected |
| REQ-21 | Fresh install | No stored hiding settings | All three show; level pickers disabled | Stale or malformed stored `hiding` falls back to defaults |
| REQ-22 | Conflict | Health dim from Dead, popularity hide up to ★; a Dead ★ repo | Entry hidden | No error expected |
| REQ-23 | Live change | Analyzed page open; popularity set to hide | Page updates, no new run, no GitHub request | No error expected |
| INV-3 | Hide active | Any hide rule | Hidden entries remain in DOM | No error expected |
| REQ-24 | Bar states | Progress, done, "No GitHub repos found" | "Settings" link present; click sends `open-settings` | No error expected |

</frozen-after-approval>

## Code Map

- `lib/messages.ts` -- `Settings` has `deadDisplay`; replace with `hiding: { health: {mode, from: 'aging'|'dead'}, popularity: {mode, upTo: 1|2|3|4}, notAnalyzed: {mode} }`, `HideMode = 'show'|'dim'|'hide'`, and defaults.
- `lib/hiding.ts` (new) -- pure `entryMode(entry: {health, popularity}, hiding): HideMode`; `health` includes `'unknown'`, `popularity` is `1..5|null`; add `strongest`.
- `lib/settings.ts` -- `readSettings` shallow merge; guard a missing or malformed `hiding` like it guards `health`/`popularity`.
- `lib/page.ts` -- `deadDisplay`, `deadEntries`, `applyDead`, `.ala-dead-dimmed/.ala-dead-hidden` CSS, `linksPerLi`, `apply()` dead block (~l.290), `watchSettings` (l.189), `onSettingsChange` (l.320), `showBar`, `bar.textContent=` at progress/done/no-repos. Not-analyzed links are built in the loop at l.216.
- `entrypoints/options/index.html`, `main.ts` -- "Dead entries" card and `#dead-display` select become "Entry hiding" with three rules; selects save immediately on `change` via `writeSettings`, as `dead` does now.
- `lib/page.test.ts` -- `DEFAULT` fixtures and `deadDisplay` tests (l.181–219) move to `hiding`; unknown-health entries are now hideable.
- `lib/settings.test.ts`, `README.md` (l.12–18 settings bullets).
- Do not change: `entrypoints/background.ts` (snapshot forwards all settings but `pat`, so `hiding` passes through), `lib/classify.ts`, `lib/github.ts`.

## Tasks & Acceptance

**Execution:**
- [x] `lib/messages.ts`, `lib/settings.ts`, `lib/settings.test.ts` -- `hiding` model, defaults, stale-shape guard -- REQ-21
- [x] `lib/hiding.ts`, `lib/hiding.test.ts` -- `entryMode` rule resolver and tests for every I/O row -- REQ-17, 19, 20, 22
- [x] `lib/page.ts`, `lib/page.test.ts` -- record each entry's target elements with its mode; apply `ala-dimmed`/`ala-hidden` (rename of the dead classes); count all links per `li` so a non-repo link also protects a shared `li`; hide not-analyzed links and their markers; re-apply on settings change even before results arrive; `setBar` helper keeps a "Settings" link in progress, done and no-repos states -- REQ-17, 19, 20, 22, 23, 24, INV-3
- [x] `entrypoints/options/index.html`, `entrypoints/options/main.ts` -- "Entry hiding" card, per-rule mode and level selects, level disabled while mode is show -- REQ-15, 16, 18, 21, 23
- [x] `README.md` -- replace dead-entry display text with entry hiding and the status-bar Settings link

**Acceptance Criteria:**
- REQ-15: Settings shall show an "Entry hiding" section with Health, Popularity, and Not analyzed rules and no "Dead entries" section.
- REQ-16: Settings shall offer show, dim, hide for Health with Aging or Dead as the starting level, and for Popularity with ★ to ★★★★.
- REQ-23: WHILE a rule's choice is show, Settings shall disable that rule's level picker.
- REQ-23: WHEN a rule choice is saved, ALA shall update open analyzed pages without a new run or GitHub request.
- REQ-24: ALA shall show the Settings link during progress, after the run ends, and on "No GitHub repos found".

## Implementation Notes

## Plan Change Log

## Review Triage Log

## Design Notes

Each entry resolves to one mode per rule; `entryMode` returns the strongest (`hide` > `dim` > `show`). Health rule matches `rank(health) >= rank(from)` with healthy < aging < dead; `unknown` health never matches it. Popularity rule matches `popularity != null && popularity <= upTo`. Not-analyzed matches non-repo links and entries with health `unknown` (includes fetch failures).

## Verification

**Commands:**
- `pnpm test` -- expected: all pass
- `pnpm typecheck` -- expected: no errors
- `pnpm build` -- expected: chrome and firefox builds succeed

**Manual checks (if no CLI):**
- Load `.output/chrome-mv3` and `.output/firefox-mv3`; on an analyzed list, set popularity to hide up to ★★ in Settings: the open page updates without re-running, hidden entries remain in the DOM.
- Click the status-bar "Settings" link in progress, done, and no-repos states: the options page opens in a tab.
- Fresh storage: all three choices show and level pickers are disabled.

## Review Triage Log (appended)

Quick review, 5 findings. Patched (real, trivial): stale "dead-entry display" in README Settings bullet; no-repos path now resets `hiding` to defaults so a previous run's rules never apply there. Rejected as low with no everyday harm or non-trivial fix: brief un-hide of not-analyzed links until the `settings` message arrives; `normalizeHiding` discarding a partly valid stored object; missing tests for shared-`li` protection, no-repos hiding, and which links the not-analyzed test hides.
