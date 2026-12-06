---
title: 'Tune the verdict'
type: feature
ticket: 'story-tune-the-verdict'
created: '2026-12-06'
status: built
baseline_revision: '975fe0521400bc86e3877f7cd20241e5a02a24d0'
route: full
route_source: auto
risk: low
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context: [_bmad-output/epic-ala/arch-epic-ala/arch-epic-ala.md, _bmad-output/epic-ala/prd-epic-ala/prd-epic-ala.md]
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** REQ-27, REQ-28, INV-2

**Problem:** The options page edits only the PAT and dead-entry display. The user cannot change the health thresholds or popularity bands, and no script produces a signed Firefox build colleagues can install permanently.

**Approach:** Add validated threshold and band fields to the options page, stored in `storage.local` through the existing settings module. Keep the per-run settings snapshot (AD-8) and prove it by test. Add a release script that signs the Firefox build via unlisted AMO signing (AD-9).

## Boundaries & Constraints

**Always:** INV-2 settings and PAT live only in `storage.local`, nothing in `storage.sync`; the PAT goes only to `api.github.com`. AD-8 classification uses the settings snapshot sent at run start. AD-9 signing uses `web-ext sign --channel=unlisted`; AMO keys come from the environment, never from the repo. A rejected save names the field and writes nothing.

**Decision (OQ-6, 2026-12-06):** The options page shows a "Grant access" button that calls `permissions.request` for `https://api.github.com/*`, with a status line showing whether access is already granted. Verified on the signed Firefox build.

**Never:** Change the PAT field or the dead-entry display setting (S1, S2). Change `classify.ts` logic or the run flow. Add a UI framework. Commit AMO keys. Store-listed publication.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| REQ-27 | Valid save | healthy = 1 month, aging = 9, known = 100, popular = 5000 | Saved; reload shows the values | No error expected |
| REQ-27 | Out-of-order months | aging ≤ healthy | Nothing saved | Message names "Aging months" |
| REQ-27 | Out-of-order stars | popular ≤ known | Nothing saved | Message names "Popular stars" |
| REQ-27 | Non-positive or non-integer | 0, negative, empty, or fractional | Nothing saved | Message names the field |
| REQ-28 | Change mid-run | Save while a run is active | Active run keeps its snapshot; the next run uses the new values | No error expected |
| OQ-6 | Access not granted | Options page opened without `api.github.com` access | Status says access is off; "Grant access" requests it and status updates | User declines: status stays "off" |
| INV-2 | Storage area | After save | `ala:settings` in `storage.local`; no `storage.sync` call | No error expected |
| AD-9 | Release | `web-ext` keys in env | Signed `.xpi` in `.output/signed/` | Script exits non-zero and names the missing env var |

</frozen-after-approval>

## Code Map

- `lib/messages.ts` -- `Settings` type (`health.healthyMaxMonths/agingMaxMonths`, `popularity.knownMinStars/popularMinStars`), `DEFAULT_SETTINGS` (3, 9, 100, 1001); reuse, do not change.
- `lib/settings.ts` -- `readSettings`/`writeSettings` (shallow merge into `ala:settings`, `storage.local`); reuse.
- `lib/classify.ts` -- already reads thresholds/bands from `settings`; unchanged.
- `entrypoints/background.ts` -- reads settings at `start`, posts `{type:'settings'}` snapshot before results (AD-8); unchanged.
- `lib/page.ts` -- `settings` set from the `settings` message at run start; `watchSettings` reacts to `deadDisplay` only; unchanged.
- `lib/page.test.ts` -- mocks `wxt/browser` (`h.store`, `h.onMessage`, `emit`); add the mid-run test here.
- `entrypoints/options/index.html`, `entrypoints/options/main.ts` -- add fields and a Save button for thresholds and bands.
- `package.json` -- scripts; `web-ext` 10.9.0 already a devDependency. `.output/` is gitignored.

## Tasks & Acceptance

**Execution:**
- [x] `lib/validate.ts` -- pure `validateTuning(input)` returning the cleaned `{health, popularity}` or `{field, message}`; positive integers, aging > healthy, popular > known -- single tested rule set
- [x] `lib/validate.test.ts` -- cases from the matrix
- [x] `entrypoints/options/index.html`, `entrypoints/options/main.ts` -- four number inputs prefilled from settings, Save writes via `writeSettings` only when valid, else shows the message and marks the field
- [x] `entrypoints/options/index.html`, `entrypoints/options/main.ts` -- "GitHub access" status plus "Grant access" button using `browser.permissions.contains/request` with `origins: ['https://api.github.com/*']`; the request runs inside the click handler
- [x] `lib/settings.test.ts` -- write/read round trip; only `storage.local` is touched (INV-2)
- [x] `lib/page.test.ts` -- a `storage.local` change mid-run does not alter markers of the active run; the next run classifies with the new values
- [x] `scripts/release-firefox.sh`, `package.json` -- `release:firefox` builds then runs `web-ext sign --channel=unlisted` with `WEB_EXT_API_KEY`/`WEB_EXT_API_SECRET`; fails clearly if unset

**Acceptance Criteria:**
- REQ-27: WHEN the user saves valid thresholds and bands, ALA shall store them and show them after reload.
- REQ-27: IF a value is non-positive, non-integer, or out of order, THEN ALA shall save nothing and name the field.
- REQ-28: WHILE a run is active, ALA shall classify with the settings read at run start.
- OQ-6: WHEN the user clicks "Grant access", ALA shall request `api.github.com` access and show the resulting state.
- AD-9: WHEN the release script runs with AMO keys, it shall produce a signed `.xpi`.

## Implementation Notes

## Plan Change Log

## Review Triage Log

Verdicts: 0 high, 0 medium, 3 low, 5 false.

| Finding | Verdict | Route | Evidence |
| --- | --- | --- | --- |
| Grant button useless on Chrome | false | rejected | Already-granted request resolves true, status "on" is correct |
| `labelToInput` duplicates LABELS | low | rejected | Drift is unlikely; fix adds structure |
| Failed `writeSettings` uncaught | low | rejected | `storage.local.set` failing is unlikely; fix adds a branch |
| Huge digit strings pass `toInt` | low | rejected | Only compared numerically; no harm |
| Aging/popular not covered by it.each | low | rejected | Validation loop is shared across fields |
| Release dir name unconfirmed | false | rejected | `.output/firefox-mv3` exists from `pnpm build` |
| Status not cleared on edit | false | rejected | Cosmetic, not a requirement |
| REQ-28 assertion weak | low | patch | Added an `ala-aging` class assertion; tests pass |
| Shallow merge in writeSettings | false | rejected | Both fields of each object always supplied |

## Design Notes

`popularMinStars` is the first star count that is "popular" (default 1001), so the field is labelled "Popular from (stars)" and shows 1001; "above 1,000" in the PRD maps to this.

## Verification

**Commands:**
- `pnpm test` -- expected: all suites pass
- `pnpm build` -- expected: Firefox and Chrome builds succeed

**Manual checks (if no CLI):**
- Set healthy to 1 month, re-run a list: entries move from healthy to aging.
- With AMO keys, `pnpm release:firefox`; a colleague installs the `.xpi` and it survives a Firefox restart (person-done step).
