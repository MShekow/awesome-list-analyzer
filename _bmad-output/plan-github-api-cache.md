---
title: 'Cache GitHub API results for a configurable time'
type: feature
ticket: ''
created: '2026-12-08'
status: built
baseline_revision: '06c9dff98e96b523fdd7ab01702895173fdd668d'
route: full
route_source: auto
risk: medium
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Every Analyze run and every contributors tooltip hits the GitHub API again, even for repos fetched minutes ago, wasting rate limit and time.

**Approach:** The background caches successful per-repo results and contributor counts in `browser.storage.local` with a timestamp, serves fresh entries without calling GitHub, and fetches only the misses. Lifetime is a setting in hours (default 24, 0 = off), with a Clear cache button on the settings page.

**Success signal:** A second Analyze run on the same page within the cache window makes no GraphQL request for already-cached repos and still shows all badges.

## Boundaries & Constraints

**Always:** INV-1/INV-2 still hold (cache never stores or sends the PAT; only the background reads/writes the cache). Only `status: 'ok'` repo results and non-null contributor counts are cached; not-found, network and rate-limit results are never cached. Cache lives in `browser.storage.local` (MV3 workers are short-lived, so in-memory is not enough).

**Never:** No caching in content scripts. No HTTP-level/ETag caching. No change to the GraphQL query or the message protocol shapes.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| C1 | All cached | run on repos all cached < cacheHours ago | results sent from cache, progress total = all, `runAnalysis` not called, `end` sent | — |
| C2 | Partial | some cached, some not | cached sent first; `runAnalysis` gets only misses; progress `done` counts cached + fetched over full total; new ok results written | — |
| C3 | Expired | entry older than cacheHours | treated as miss and refetched | — |
| C4 | Disabled | cacheHours = 0 | cache never read or written | — |
| C5 | Failures | fetch returns unknown/not-found, contributors null | not cached | — |
| C6 | Storage fails | storage get/set rejects | run proceeds as uncached | errors swallowed |
| C7 | Contributors | cached count fresh | responds with it, no fetch | — |
| C8 | Clear | Clear cache clicked | all cache entries removed, settings and PAT kept | — |

</frozen-after-approval>

## Code Map

- `lib/background.ts` -- `createBackgroundHandlers`; `onConnect` (start → runAnalysis) and `onMessage` contributors branch are where cache lookups/writes go. `BackgroundDeps` gets a `cache` dep.
- `lib/background.test.ts` -- `setup()` fakes deps; extend with an in-memory cache fake.
- `lib/github.ts` -- `runAnalysis`/`fetchContributors`: leave unchanged.
- `lib/messages.ts` -- `Settings`, `DEFAULT_SETTINGS`: add `cacheHours: number` (24).
- `lib/settings.ts` -- `readSettings` normalizes stale shapes; fall back to default when `cacheHours` is not a finite number ≥ 0.
- `lib/validate.ts` -- existing tuning validation style; add cache-hours validation here.
- `entrypoints/background.ts` -- wire real cache over `browser.storage.local`.
- `entrypoints/options/index.html`, `main.ts` -- new "Cache" card.
- `README.md` -- Settings line and `lib/` module list.

## Tasks & Acceptance

**Execution:**
- [x] `lib/cache.ts` (+ `lib/cache.test.ts`) -- `createCache(storage, now)` with `get(kind, keys, maxAgeMs)`, `set(kind, entries)`, `clear()`; storage keys `ala:cache:<kind>:<repo>` holding `{ at, value }`; `clear()` removes every `ala:cache:` key -- isolated, testable over a storage-like interface.
- [x] `lib/messages.ts`, `lib/settings.ts` (+ test) -- add and normalize `cacheHours`.
- [x] `lib/validate.ts` (+ test) -- `validateCacheHours(str)`: integer 0–720, else message.
- [x] `lib/background.ts` (+ test) -- use cache in start and contributors flows per matrix C1–C7; all cache calls wrapped so failures fall back to uncached.
- [x] `entrypoints/background.ts` -- pass `createCache(browser.storage.local, Date.now)`.
- [x] `entrypoints/options/index.html`, `main.ts` -- Cache card: hours number input, Save, Clear cache button, status text. Clear calls `createCache(browser.storage.local).clear()` (options page is extension-privileged; no PAT involved).
- [x] `README.md` -- document cache setting and `cache` module.

**Acceptance Criteria:**
- WHEN the settings page opens, the system shall show the current cache hours (24 by default).
- WHEN an invalid hours value is saved, the system shall show an error and not save it.

## Implementation Notes

## Plan Change Log

## Review Triage Log

- false -- duplicate repos collapse in cache hits: page.ts sends `[...byRepo.keys()]`, so repos are unique.
- false -- fire-and-forget cache write: the next run reads storage after the write is issued; failures are intentionally swallowed (C6).
- low, rejected -- `as any` on storage: cosmetic, existing entrypoints already use it; fix would add typing complexity.
- false -- looser read-side normalization matches the plan's stated behavior.
- low, rejected -- no options-page tests: AGENTS.md says entrypoints are verified by loading the build.

## Design Notes

Expired entries stay in storage until overwritten or cleared; acceptable at this scale (one small object per repo). Cached results reuse the existing `results` message, so the content script needs no change.

## Verification

**Commands:**
- `pnpm test` -- expected: all pass
- `pnpm typecheck` -- expected: no errors

**Manual checks (if no CLI):**
- `pnpm build`, load `.output/chrome-mv3`, run Analyze twice on an awesome list; second run shows badges near-instantly with no GraphQL request in the background's network tab. Clear cache, run again: requests return.
