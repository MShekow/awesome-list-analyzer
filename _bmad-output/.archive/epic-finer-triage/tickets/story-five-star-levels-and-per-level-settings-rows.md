---
id: 1
type: story
title: "Five star levels and per-level settings rows"
parent: epic-finer-triage
covers: [REQ-01, REQ-02, REQ-03, REQ-04, REQ-05, REQ-06, REQ-07, REQ-08, REQ-09, REQ-10, REQ-11, REQ-12, REQ-13, REQ-14]
invariants: [INV-1, INV-2]
context: [lib/messages.ts, lib/classify.ts, lib/validate.ts, lib/page.ts, entrypoints/options/main.ts, entrypoints/options/index.html, _bmad-output/.archive/epic-ala/ux-epic-ala/DESIGN.md]
after: []
refined: true
hitl: false
risk: medium
---

# Five star levels and per-level settings rows

## Description

Popularity shows 1 to 5 stars, optionally with the star count, and health uses days; Settings shows one row per level with read-only lower limits that update live. This lays down the settings model that story 2's hiding pickers build on.

## Requirements

- **REQ-01 — Five levels:** ALA shall assign each analyzed repo one popularity level from 1 to 5 using four ascending star thresholds.
- **REQ-02 — Default thresholds:** ALA shall default the four thresholds to 100, 1,000, 10,000, and 50,000 stars, each the lowest star count of the next level.
- **REQ-03 — Star badge:** ALA shall show the popularity badge as 1 to 5 star symbols, without text labels such as "known" or "popular".
- **REQ-03 — Badge hover:** WHEN the user hovers the popularity badge, ALA shall show the star range of that level.
- **REQ-04 — Star count option:** WHILE the "show star counts" setting is on, ALA shall append the repo's star count in parentheses after the star symbols.
- **REQ-04 — Count toggle location:** Settings shall show the "show star counts" checkbox in the popularity section.
- **REQ-05 — Count format:** ALA shall format star counts below 1,000 as the exact number and from 1,000 upward in compact form, for example "3k".
- **REQ-06 — Count default:** ALA shall default the "show star counts" setting to off.
- **REQ-07 — Day thresholds:** ALA shall classify health by last-commit age in whole days.
- **REQ-08 — Default health:** ALA shall default health to Healthy 0–89 days, Aging 90–270 days, and Dead above 270 days.
- **REQ-08 — Archived stays dead:** IF a repo is archived, THEN ALA shall assign health Dead regardless of commit age.
- **REQ-09 — One row per level:** Settings shall show three health rows and five popularity rows, each labeled with its level name or star symbols.
- **REQ-10 — Editable upper limit:** Settings shall let the user edit the upper limit of every row except the last in each band.
- **REQ-11 — Derived lower limit:** Settings shall show each row's lower limit read-only: 0 on the first row, else the previous upper limit plus one.
- **REQ-12 — Live update:** WHEN the user edits a row's upper limit, Settings shall update the next row's lower limit before the user saves.
- **REQ-13 — Last row open:** Settings shall show the last row of each band as "above" the previous row's upper limit, without an editable value.
- **REQ-14 — Order check:** IF a row's upper limit is not a whole number greater than its lower limit, THEN Settings shall mark that field invalid, show an error, and not save.
- **REQ-14 — Saved values apply:** WHEN the user saves valid limits, ALA shall use them from the next Analysis run.

## Invariants & Boundaries

- Binding invariants: `INV-1` (read-only access), `INV-2` (token stays local); the existing tests in `lib/github.test.ts` and `lib/manifest.test.ts` keep passing.
- Must not change: the dead-entry display behavior (story 2 replaces it), the PAT section, health signal fetching.
- No migration of old 3-level stored settings; defaults replace them (epic Decision 2026-12-07).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| REQ-01, REQ-02 | Default settings; stars 99, 100, 999, 1,000, 9,999, 10,000, 49,999, 50,000 | Levels 1, 2, 2, 3, 3, 4, 4, 5 | Unit test `lib/classify.test.ts` |
| REQ-03 | Analyzed repo with 3,200 stars, counts off | Badge text is exactly "★★★" | Manual on built extension |
| REQ-04, REQ-05 | Counts on; stars 200, 3,200, 1,500,000 | "★★ (200)", "★★★ (3k)", "★★★★★ (1.5M)" | Unit test of formatter + manual |
| REQ-06, REQ-08 | Fresh install | Counts checkbox off; health rows show 0–89, 90–270, above 270 days | Unit test of defaults + manual |
| REQ-07 | Last commit 89 days ago, 90 days ago, 271 days ago | Healthy, Aging, Dead | Unit test `lib/classify.test.ts` |
| REQ-08 archived | Archived repo, commit yesterday | Dead | Unit test |
| REQ-11, REQ-12 | Type 60 into Healthy's upper limit, do not save | Aging row lower limit reads 61 | Manual in options page |
| REQ-14 | Aging upper limit 50 while Healthy upper is 60 | Field marked invalid, error shown, storage unchanged | Unit test `lib/validate.test.ts` + manual |

Verify: With defaults, a 3,200-star repo shows ★★★ (and "★★★ (3k)" with counts on); in Settings, setting Healthy's upper limit to 60 shows Aging starting at 61 before saving.

## References

- parent — _bmad-output/epic-finer-triage/epic-finer-triage.md, section Requirements
- design — _bmad-output/.archive/epic-ala/ux-epic-ala/DESIGN.md

## Notes

- Assumption: Compact format rounds down: whole thousands below 1 million (3,200 → "3k", 49,999 → "49k"), one decimal for millions with ".0" dropped (1,500,000 → "1.5M", 2,000,000 → "2M").
- Assumption: Popularity rows edit the upper limit (99, 999, 9,999, 49,999); stored thresholds are those values plus one.
- Assumption: Health row labels stay Healthy / Aging / Dead; popularity rows are labeled ★ to ★★★★★.
