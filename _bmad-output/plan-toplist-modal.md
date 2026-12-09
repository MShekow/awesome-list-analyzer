---
title: 'Toplist button and modal table'
type: feature
ticket: ''
created: '2026-12-09'
status: built
baseline_revision: 'ea017a067d4058b14d73bbbedd0d0ef406a9d605'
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

**Problem:** After an analysis the user sees per-link pills but has no overview of the best repos on the page. They must scan the whole list.

**Approach:** Once analysis has completed, show a Toplist button; clicking it opens a modal with a sortable table of the analyzed GitHub repos, built from the results already in memory.

## Boundaries & Constraints

**Always:** INV-1/INV-2: no new GitHub requests, no PAT in the content script. INV-3: do not remove or alter original page entries. Data comes from the existing `results` map and `classify`. Dark/light theming uses the existing `--ala-*` CSS variables. README updated.

**Decisions:** Toplist button sits inside the status bar (works on non-GitHub pages too), shown only after a run completes. Table lists all analyzed repos (including Unknown and dead), ignoring hiding settings. Columns, all sortable: Repo (link), Health, Popularity (stars), Last commit, Open issues, Open PRs, Latest release; no rank, no contributors. Default sort: stars descending. Secondary criterion: the clicked column is primary; ties break by stars descending, then repo name ascending.

**Never:** No new background messages. No UI framework. No persistence of sort order (unless decided below).

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| TL-1 | Before or during a run | No completed run | Toplist button not visible | n/a |
| TL-2 | Run completed | Results present | Button visible; click opens modal with table | n/a |
| TL-3 | Header click | Sortable column | Sorts asc/desc on repeat click, `aria-sort` set | n/a |
| TL-4 | Unknown repo | `status: unknown` | Row shown with blanks, always sorted after known repos | n/a |
| TL-5 | New run starts | Modal open or closed | Button hides, modal closes | n/a |
| TL-6 | Close | Esc, backdrop, close button | Modal closes, focus returns to button | n/a |

</frozen-after-approval>

## Code Map

- `lib/page.ts` -- `runOnPage` holds `results` (Map of `RepoResult`), `settings`, `showDone` (end of run), `onSettingsChange` (re-classifies); `setRunning`/`onRunState` run-state pub-sub; CSS string with `--ala-*` vars; `el()` helper.
- `lib/button.ts` -- Analyze button; not changed (Toplist lives in the status bar).
- `lib/classify.ts` -- `classify(signals, settings, now)` gives health and popularity level.
- `lib/format.ts` -- `formatStars`.
- `lib/page.test.ts` -- jsdom tests using `tests/fixtures/readme.html`; mocks `wxt/browser`.

## Tasks & Acceptance

**Execution:**
- [x] `lib/toplist.ts` + `lib/toplist.test.ts` -- pure `buildRows`/`sortRows` and DOM `openToplist` modal (`role=dialog`, `aria-modal`, Esc/backdrop close, focus return) -- logic testable in `lib/`
- [x] `lib/page.ts` -- expose completed-run rows, a "has results" state and listener; add modal CSS; reset on new run -- source of data
- [x] `lib/page.ts` (`showDone`) -- add Toplist button to the status bar, created only on completion -- placement
- [x] `README.md` -- document Toplist

**Acceptance Criteria:**
- TL-1..TL-6 as in the matrix.
- WHEN settings change after a run, the table shall reflect the re-classified values.
- `pnpm test` and `pnpm typecheck` pass.

## Implementation Notes

## Plan Change Log

## Review Triage Log

- medium, patch: stale opener/second modal after settings change -- fixed with `setOpener`/`isOpen`.
- low, patch: focus lost after `update` -- fixed by refocusing the dialog.
- medium, patch: empty-results run showed Toplist -- button now needs results.
- medium, patch: missing settings-change test -- added.
- low, rejected: no focus trap -- fix adds complexity, Esc and backdrop work.
- false/low: new-run reset fragility, "Not fetched" label, README placement -- no defect.

## Verification

**Commands:**
- `pnpm test` -- expected: all pass
- `pnpm typecheck` -- expected: no errors

**Manual checks:**
- `pnpm build`, load the build, analyze an awesome list, open the Toplist, sort each column, test dark mode.
