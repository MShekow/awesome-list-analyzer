---
id: 2
type: story
title: "Entry hiding and a Settings link in the status bar"
parent: epic-finer-triage
covers: [REQ-15, REQ-16, REQ-17, REQ-18, REQ-19, REQ-20, REQ-21, REQ-22, REQ-23, REQ-24]
invariants: [INV-3]
context: [lib/messages.ts, lib/page.ts, entrypoints/options/main.ts, entrypoints/options/index.html, entrypoints/background.ts, _bmad-output/.archive/epic-ala/ux-epic-ala/DESIGN.md]
after: [1]
refined: true
hitl: false
risk: medium
---

# Entry hiding and a Settings link in the status bar

## Description

Settings' new Entry hiding section dims or hides entries by health level, popularity level, and not-analyzed state, live on analyzed pages; the status bar links to Settings. Builds on story 1's five popularity levels and day-based health.

## Requirements

- **REQ-15 — Section rename:** Settings shall replace the "Dead entries" section with an "Entry hiding" section holding three rules: Health, Popularity, and Not analyzed.
- **REQ-16 — Health hiding:** Settings shall let the user choose show, dim, or hide for health, and pick Aging or Dead as the level it starts from.
- **REQ-17 — Health direction:** ALA shall apply the health choice to entries at the chosen health level or worse.
- **REQ-18 — Popularity hiding:** Settings shall let the user choose show, dim, or hide for popularity, and pick a star level from ★ to ★★★★ it applies up to.
- **REQ-19 — Popularity direction:** ALA shall apply the popularity choice to entries at the chosen star level or below.
- **REQ-20 — Not-analyzed hiding:** ALA shall apply the "Not analyzed" choice to "not analyzed" links and to repos with health unknown.
- **REQ-21 — Hiding defaults:** ALA shall default all three entry-hiding choices to show.
- **REQ-22 — Strongest wins:** IF several entry-hiding rules match one entry, THEN ALA shall apply the strongest, with hide over dim over show.
- **REQ-23 — Live hiding:** WHEN the user saves an entry-hiding change, ALA shall update dimmed and hidden entries on open analyzed pages without a new Analysis run.
- **REQ-23 — Level picker disabled:** WHILE a rule's choice is show, Settings shall disable that rule's level picker.
- **REQ-24 — Bar settings link:** WHEN ALA shows the status bar, the status bar shall contain a "Settings" link that opens ALA Settings in a tab.
- **REQ-24 — Link in every state:** ALA shall show the Settings link during progress, after the run ends, and on "No GitHub repos found".

## Invariants & Boundaries

- Binding invariants: `INV-3` (original content preserved): hiding uses CSS classes only; every entry stays in the DOM.
- Must not change: classification thresholds and badges from story 1; the existing error-bar "Open settings" link.
- The status-bar link reuses the existing `open-settings` runtime message; the content script never calls GitHub.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| REQ-17 | Health hide from Aging | Aging and Dead entries hidden; Healthy shown | Unit test of rule resolver + manual |
| REQ-19 | Popularity dim up to ★★ | ★ and ★★ entries dimmed; ★★★+ shown | Unit test of rule resolver + manual |
| REQ-20 | Not analyzed hide | "not analyzed" links and unknown-health repos hidden | Unit test + manual |
| REQ-21 | Fresh install | All three choices show; level pickers disabled | Manual in options page |
| REQ-22 | Health dim from Dead + popularity hide up to ★; a Dead ★ repo | Entry hidden | Unit test of rule resolver |
| REQ-23 | Analyzed page open; change popularity to hide in Settings | Page updates without re-run | Manual on built extension |
| INV-3 | Any hide rule active | Hidden entries still present in DOM | `lib/page.test.ts` |
| REQ-24 | Status bar shown (progress, done, no repos) | "Settings" link present; click opens options page | `lib/page.test.ts` for presence + manual click in Firefox and Chrome |

Verify: On an analyzed awesome-list, choosing hide for popularity at ★★ and below hides those entries without re-running, they remain in the DOM, and the status-bar link opens Settings.

## References

- parent — _bmad-output/epic-finer-triage/epic-finer-triage.md, section Requirements
- design — _bmad-output/.archive/epic-ala/ux-epic-ala/DESIGN.md

## Notes

- Assumption: The summary-bar counts keep counting hidden entries; hiding changes display only.
- Assumption: Popularity picker stops at ★★★★; hiding ★★★★★ and below would hide every analyzed repo.
- Assumption: README.md's settings section is updated in this story (project policy on user-visible changes).
