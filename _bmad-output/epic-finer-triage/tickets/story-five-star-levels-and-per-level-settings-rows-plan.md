---
title: 'Five star levels and per-level settings rows'
type: feature
ticket: 1
created: '2026-12-07'
status: done
baseline_revision: '7850237ee8172763f61a046b4aec2437fbab59a8'
route: full
route_source: auto
risk: medium
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context: [lib/messages.ts, lib/classify.ts, lib/validate.ts, lib/page.ts, entrypoints/options/main.ts, entrypoints/options/index.html, _bmad-output/.archive/epic-ala/ux-epic-ala/DESIGN.md]
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** REQ-01, REQ-02, REQ-03, REQ-04, REQ-05, REQ-06, REQ-07, REQ-08, REQ-09, REQ-10, REQ-11, REQ-12, REQ-13, REQ-14, INV-1, INV-2

**Problem:** Popularity has three named levels, health thresholds are in months, and Settings shows four loose number fields with no sense of the resulting ranges.

**Approach:** Replace the settings model with day-based health limits, four ascending star thresholds, and a `showStarCounts` flag. Render star badges (optionally with count) and rebuild the thresholds card as one row per level with read-only, live-updating lower limits.

## Boundaries & Constraints

**Always:** INV-1 and INV-2: no new GitHub requests, PAT handling untouched; `lib/github.test.ts` and `lib/manifest.test.ts` keep passing. Archived repos are Dead regardless of age. Stored popularity thresholds are the row's upper limit plus one (99, 999, 9,999, 49,999 shown; 100, 1,000, 10,000, 50,000 stored). Count format: below 1,000 exact; 1,000 to under 1M whole thousands rounded down ("3k", "49k"); 1M+ one decimal rounded down with ".0" dropped ("1.5M", "2M").

**Never:** Migrate old 3-level stored settings. Change dead-entry display behavior or the "Dead entries" card (story 2 replaces them). Touch the PAT section or health signal fetching. Add hiding pickers or the status-bar settings link (story 2).

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| REQ-01, REQ-02 | Level boundaries | Defaults; stars 99, 100, 999, 1000, 9999, 10000, 49999, 50000 | Levels 1, 2, 2, 3, 3, 4, 4, 5 | No error expected |
| REQ-07, REQ-08 | Day boundaries | Defaults; last commit 89, 90, 270, 271 days ago | Healthy, Aging, Aging, Dead | No error expected |
| REQ-08 | Archived | Archived, commit yesterday | Dead | No error expected |
| REQ-03 | Badge | 3,200 stars, counts off | Pill text "★★★"; hover shows "1,000 to 9,999 stars." | No error expected |
| REQ-04, REQ-05 | Counts on | Stars 200, 3,200, 1,500,000 | "★★ (200)", "★★★ (3k)", "★★★★★ (1.5M)" | No error expected |
| REQ-06 | Fresh install | No stored settings | `showStarCounts` false; health rows 0–89, 90–270, above 270 | No error expected |
| REQ-11, REQ-12 | Live lower limit | Healthy upper typed 60, unsaved | Aging lower reads 61 | No error expected |
| REQ-13 | Last row | Any band | Last row shows "above N" (N = previous upper), no input | No error expected |
| REQ-14 | Order | Aging upper 50, Healthy upper 60; or non-integer / blank | Field `aria-invalid`, error text, storage unchanged | Validation returns `{field, message}` |
| REQ-14 | Valid save | Valid limits saved | Next run's classify uses them | No error expected |

</frozen-after-approval>

## Code Map

- `lib/messages.ts` -- `Settings` (`health.{healthyMaxMonths,agingMaxMonths}`, `popularity.{known,popular}MinStars`), `Verdict.popularity` ('niche'|'known'|'popular'), `DEFAULT_SETTINGS`. Change to `health.{healthyMaxDays,agingMaxDays}`, `popularity.thresholds: [n,n,n,n]`, `showStarCounts`, `Verdict.popularity: 1|2|3|4|5|null`. Keep `deadDisplay`.
- `lib/classify.ts` -- `monthsBack` + month comparison; replace with whole-day age (`floor((now - commit)/86_400_000)`); healthy if age <= healthyMaxDays, aging if <= agingMaxDays, else dead. Level = 1 + count of thresholds <= stars.
- `lib/validate.ts` -- `validateTuning` with `LABELS` keyed by field; error `field` is the label which options `labelToInput` maps back. Rework for 2 health + 4 popularity upper limits with "greater than lower limit" rule; return `Tuning` shape matching new settings (popularity thresholds = upper+1).
- `lib/page.ts` -- `healthMeaning`, `popMeaning`, `pill()` (label built as `${icon} ${word}`), popularity pill at the `v.popularity` block in `apply`; update `healthMeaning` to days, star-only pill label, count suffix when `settings.showStarCounts`. `settings` arrives via the `'settings'` port message merged over `DEFAULT_SETTINGS`.
- `lib/settings.ts` -- `readSettings`/`writeSettings` shallow-merge over defaults; no change expected (old stored shapes simply lack new keys; `readSettings` must not crash on a stale stored object, defaults fill via spread but nested `health`/`popularity` come from the stored value, so guard against stale nested shape by discarding them).
- `entrypoints/options/index.html`, `entrypoints/options/main.ts`, `entrypoints/options/style.css` -- replace "Health and popularity" card's inputs with per-level rows; add "show star counts" checkbox in the popularity section; saving through existing Save thresholds button writes tuning + `showStarCounts`.
- `lib/classify.test.ts`, `lib/validate.test.ts`, `lib/page.test.ts`, `lib/settings.test.ts` -- update to new model (`page.test.ts` has `DEFAULT` fixtures and a `'★ Niche'` assertion).
- `README.md` -- marker and settings bullets lines 9–18.
- Do not change: `lib/github.ts`, `entrypoints/background.ts` logic (it forwards settings minus PAT; verify it passes the new fields through).

## Tasks & Acceptance

**Execution:**
- [x] `lib/messages.ts`, `lib/classify.ts`, `lib/classify.test.ts` -- new settings model, day-based health, 5 levels -- REQ-01, 02, 06, 07, 08
- [x] `lib/format.ts`, `lib/format.test.ts` -- `formatStars(n)` compact formatter and level range text helper -- REQ-05
- [x] `lib/validate.ts`, `lib/validate.test.ts` -- row-based validation -- REQ-14
- [x] `lib/settings.ts`, `lib/settings.test.ts` -- tolerate stale stored shape by falling back to defaults for `health`/`popularity` -- epic Decision (no migration)
- [x] `lib/page.ts`, `lib/page.test.ts` -- star badge, count option, hover range, day-based health card text -- REQ-03, 04
- [x] `entrypoints/options/{index.html,main.ts,style.css}` -- per-level rows, live lower limits, "above" last rows, count checkbox -- REQ-04, 09–13
- [x] `README.md` -- update marker/settings descriptions

**Acceptance Criteria:**
- REQ-09: Settings shall show three health rows (Healthy, Aging, Dead) and five popularity rows (★ to ★★★★★).
- REQ-10: Settings shall provide an editable upper-limit input for every row except the last of each band.
- REQ-11: Settings shall show each lower limit read-only, 0 on the first row else previous upper + 1.
- REQ-04: Settings shall show the "show star counts" checkbox inside the popularity section.

## Implementation Notes

## Plan Change Log

## Review Triage Log

## Design Notes

Popularity rows edit the upper limit but storage keeps the lowest star count of each next level, so classify stays a simple threshold count. Settings page computes lower limits from the inputs' current values on `input` events; invalid or blank input yields no lower-limit update (show "—") until corrected.

## Verification

**Commands:**
- `pnpm test` -- expected: all pass
- `pnpm typecheck` -- expected: no errors
- `pnpm build` -- expected: chrome and firefox builds succeed

**Manual checks (if no CLI):**
- Load `.output/chrome-mv3`; a 3,200-star repo shows "★★★" (and "★★★ (3k)" with counts on).
- Options page: typing 60 in Healthy's upper limit shows Aging lower limit 61 before saving; Aging upper 50 shows an error and does not save.

## Review Triage Log (appended)

Quick review, 9 findings. Patched (medium/low, real): duplicated label constants in options `main.ts` now imported from `lib/validate.ts`; popularity pill `aria-label` now includes the star count. Rejected as low with non-trivial fixes or no reachable harm: shared default object returned on stale settings, thresholds element type check, future-dated commit, live-lower vs validation mismatch for unsaved invalid input, extra page-level count tests.
