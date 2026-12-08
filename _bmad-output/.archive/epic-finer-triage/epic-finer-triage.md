---
type: epic
title: "Finer triage: five popularity levels, per-level settings, entry hiding"
okrs: []
invariants: [INV-1, INV-2, INV-3]
sources: [_bmad-output/.archive/epic-ala/epic-ala.md]
companions: [_bmad-output/.archive/epic-ala/ux-epic-ala/DESIGN.md, _bmad-output/.archive/epic-ala/ux-epic-ala/EXPERIENCE.md]
after: []
refined: true
risk: medium
---

# Finer triage: five popularity levels, per-level settings, entry hiding

## Description

Extends the shipped ALA extension (archived [epic-ala](../.archive/epic-ala/epic-ala.md)). Popularity gets five star levels, Settings shows one row per level with live-updating lower limits, "Dead entries" becomes "Entry hiding" for health, popularity, and not-analyzed links, the badge can show star counts, and the status bar links to Settings. Source: user request in chat, 2026-12-07.

## Outcome

The user filters an awesome-list by health and popularity with finer levels and reaches Settings straight from the page.

## OKRs

None set; hobby stakes (Decision below).

## Invariants

- **INV-1 — Read-only access:** ALA shall send only read requests to the GitHub API.
- **INV-2 — Token stays local:** ALA shall send the PAT only to the GitHub API.
- **INV-3 — Original content preserved:** ALA shall not delete original entries from the awesome-list page.

## Requirements

**Popularity levels**
- **REQ-01 — Five levels:** ALA shall assign each analyzed repo one popularity level from 1 to 5 using four ascending star thresholds.
- **REQ-02 — Default thresholds:** ALA shall default the four thresholds to 100, 1,000, 10,000, and 50,000 stars, each the lowest star count of the next level.
- **REQ-03 — Star badge:** ALA shall show the popularity badge as 1 to 5 star symbols, without text labels such as "known" or "popular".
- **REQ-04 — Star count option:** WHILE the "show star counts" setting is on, ALA shall append the repo's star count in parentheses after the star symbols.
- **REQ-05 — Count format:** ALA shall format star counts below 1,000 as the exact number and from 1,000 upward in compact form, for example "3k".
- **REQ-06 — Count default:** ALA shall default the "show star counts" setting to off.

**Health in days**
- **REQ-07 — Day thresholds:** ALA shall express health thresholds in days of last-commit age.
- **REQ-08 — Default health:** ALA shall default health to Healthy 0–89 days, Aging 90–270 days, and Dead above 270 days.

**Settings rows**
- **REQ-09 — One row per level:** Settings shall show one row per health level and one row per popularity level.
- **REQ-10 — Editable upper limit:** Settings shall let the user edit the upper limit of every level except the last.
- **REQ-11 — Derived lower limit:** Settings shall show each row's lower limit as read-only, equal to the previous row's upper limit plus one, and 0 on the first row.
- **REQ-12 — Live update:** WHEN the user changes a row's upper limit, Settings shall update the next row's lower limit immediately.
- **REQ-13 — Last row open:** Settings shall show the last row of each band as "above" the previous row's upper limit, without an editable value.
- **REQ-14 — Order check:** IF a row's upper limit is not greater than the previous row's upper limit, THEN Settings shall show an error and not save.

**Entry hiding**
- **REQ-15 — Section rename:** Settings shall replace the "Dead entries" section with an "Entry hiding" section.
- **REQ-16 — Health hiding:** Settings shall let the user choose show, dim, or hide for health, and the health level from which it applies.
- **REQ-17 — Health direction:** ALA shall apply the health choice to entries at the chosen health level or worse.
- **REQ-18 — Popularity hiding:** Settings shall let the user choose show, dim, or hide for popularity, and the star level up to which it applies.
- **REQ-19 — Popularity direction:** ALA shall apply the popularity choice to entries at the chosen star level or below.
- **REQ-20 — Not-analyzed hiding:** Settings shall let the user choose show, dim, or hide for "not analyzed" links and repos with unknown health.
- **REQ-21 — Hiding defaults:** ALA shall default every entry-hiding choice to show.
- **REQ-22 — Strongest wins:** IF several entry-hiding rules match one entry, THEN ALA shall apply the strongest, with hide over dim over show.
- **REQ-23 — Live hiding:** WHEN the user changes an entry-hiding choice, ALA shall update dimmed and hidden entries on analyzed pages without a new Analysis run.

**Settings access**
- **REQ-24 — Bar settings link:** WHEN ALA shows the status bar on a page, the status bar shall contain a link that opens ALA Settings.

## Story Coverage Matrix

| Story | Chunky Vertical Slice | Requirements Covered | Binding Invariants | OKRs Moved |
| --- | --- | --- | --- | --- |
| **S1** | Five star levels, day-based health, per-level Settings rows, star counts in badge | REQ-01 – REQ-14 | INV-1, INV-2 | — |
| **S2** | Entry hiding for health, popularity, not analyzed; Settings link in status bar | REQ-15 – REQ-24 | INV-3 | — |

## Done when

- On `github.com/ottosulin/awesome-ai-security`, every analyzed repo shows 1–5 stars matching the default thresholds, with counts such as "(3k)" when the option is on (REQ-01–REQ-06).
- In Settings, editing the Healthy upper limit to 60 shows Aging starting at 61 before saving (REQ-11, REQ-12).
- Hiding popularity at ★★ and below hides those entries on an analyzed page without re-running, and the page still contains them in the DOM (REQ-19, REQ-23, INV-3).
- Clicking the status-bar link opens ALA Settings in Firefox and Chrome (REQ-24).
- `pnpm test` and `pnpm typecheck` pass, including the existing INV-1 and INV-2 tests.

## Boundaries

- Non-goal: migrating saved settings from the 3-level format; the extension was never released (Decision below).
- Non-goal: changing how health signals are fetched or which signals exist.
- Non-goal: hiding or dimming by any signal other than health level, popularity level, and analyzed state.

## References

- source — _bmad-output/.archive/epic-ala/epic-ala.md, sections Requirements (REQ-15, REQ-20, REQ-27)
- design — _bmad-output/.archive/epic-ala/ux-epic-ala/DESIGN.md
- design — _bmad-output/.archive/epic-ala/ux-epic-ala/EXPERIENCE.md

## Notes

- Decision (2026-12-07): Health thresholds move from months to days; defaults 89 and 270 days (user).
- Decision (2026-12-07): Popularity hiding applies at or below the chosen star level (user).
- Decision (2026-12-07): Unknown-health repos follow the "not analyzed" hiding choice (user).
- Decision (2026-12-07): When rules conflict, the strongest wins: hide over dim over show (user).
- Decision (2026-12-07): No migration of 3-level saved settings; never released, so defaults replace them (user).
- Decision (2026-12-07): Hobby stakes; no OKR, no epic PRD, no UX or architecture pass (user chose Sofia directly).
- Assumption: Archived repos stay Dead regardless of commit age, as today.
- Assumption: The settings page saves with its existing Save button; only lower limits update live.
