---
id: 2
type: story
title: "Triage the results"
parent: epic-ala
covers: [REQ-01, REQ-18, REQ-19, REQ-20, REQ-31]
okrs: [OKR-1]
invariants: [INV-3]
context: [_bmad-output/epic-ala/arch-epic-ala/arch-epic-ala.md, _bmad-output/epic-ala/prd-epic-ala/prd-epic-ala.md, _bmad-output/epic-ala/ux-epic-ala/DESIGN.md, _bmad-output/epic-ala/ux-epic-ala/EXPERIENCE.md]
after: [1]
refined: true
hitl: false
risk: medium
---

# Triage the results

## Description

The user starts a run from an Analyze button beside the README, reads a summary bar with counts and run duration, sees all signals on hover, and dims or hides dead entries. This story also applies the final marker visuals from Sally's `ux-epic`.

## Requirements

- **REQ-01 — Injected button:** WHEN the user opens a github.com repo page that shows a README, ALA shall show an Analyze button beside the README.
- **REQ-01 — Button starts run:** WHEN the user clicks the injected Analyze button, ALA shall start an Analysis run on that page.
- **REQ-18 — Signal detail:** WHEN the user hovers over a marker, ALA shall show all Health signals for that repo.
- **REQ-18 — Contributor count:** WHEN the user hovers over a marker, ALA shall show that repo's contributor count.
- **REQ-19 — Summary bar:** WHEN an Analysis run ends, ALA shall show a summary bar with counts per Health class, "unknown", and "not analyzed".
- **REQ-31 (OKR-1) — Show duration:** WHEN an Analysis run ends, ALA shall show the run duration in the summary bar.
- **REQ-20 — Dead-entry display:** ALA shall show Entries with Health class "dead" as normal, dimmed, or hidden, according to Settings.
- **REQ-20 — Display setting:** ALA shall let the user choose the dead-entry display mode on the options page.
- **REQ-20 — Live display change:** WHEN the user changes the dead-entry display mode, ALA shall apply it to the current page without a new run.

## Invariants & Boundaries

- Binding invariants: `INV-3` (original content preserved)
- Binding decisions: AD-4 (additive, tagged DOM changes), AD-6 (contributor count on hover).
- Must not change: S1 extraction, fetching, and classification.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| REQ-01 | github.com repo page with README; repo page without README | Button shown; no button | Vitest + happy-dom |
| REQ-18 | Hover a marker | All signals including contributor count; one contributors request per repo per page | Mocked fetch test |
| REQ-19, REQ-31 | Run ends with mixed results | Counts match markers; duration shown | Unit test |
| REQ-20 | Mode hidden, then dimmed, then normal | Dead entries hidden, dimmed, shown; DOM still holds every entry | Unit test |
| INV-3 | Hidden mode | Entries still in DOM | Unit test |

Verify: On `github.com/ottosulin/awesome-ai-security`, click the injected button, read the summary bar, hover one marker, then set hidden mode and see dead entries disappear without a new run.

## References

- parent — _bmad-output/epic-ala/epic-ala.md, section Requirements
- prd — _bmad-output/epic-ala/prd-epic-ala/prd-epic-ala.md, section Journeys and flows (UJ-1)
- architecture — _bmad-output/epic-ala/arch-epic-ala/arch-epic-ala.md, section Component and state flows (Display), AD-4, AD-6
- ux — _bmad-output/epic-ala/ux-epic-ala/EXPERIENCE.md (visuals, copy, states), DESIGN.md (tokens), mockups/triage.html

## Notes

- Decision: OQ-5 resolved by Sally's `ux-epic` run (`ux-epic-ala/`). User-facing text never shows the abbreviation "ALA".
- Dependency: Unknown-pill hover reasons need S1 to record a cause per repo (rate limit, unreachable, not found).
