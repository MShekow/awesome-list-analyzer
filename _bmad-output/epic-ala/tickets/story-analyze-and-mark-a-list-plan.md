---
title: 'Analyze and mark a list'
type: feature
ticket: 'story-analyze-and-mark-a-list'
created: '2026-12-04'
status: built
baseline_revision: '9acfd0756ccc7fb49ef5c1dcd08fe88300321fab'
route: full
route_source: auto
risk: high
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context: [_bmad-output/epic-ala/arch-epic-ala/arch-epic-ala.md, _bmad-output/epic-ala/prd-epic-ala/prd-epic-ala.md]
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** REQ-02, REQ-03, REQ-04, REQ-05, REQ-06, REQ-07, REQ-08, REQ-09, REQ-10, REQ-11, REQ-12, REQ-13, REQ-14, REQ-15, REQ-16, REQ-17, REQ-21, REQ-22, REQ-23, REQ-24, REQ-25, REQ-26, REQ-27 (PAT field only), REQ-29, REQ-30, INV-1, INV-2, INV-3, OKR-1

**Problem:** The repo is greenfield. A user cannot yet analyze an awesome-list page and see which repos are stale or popular.

**Approach:** Scaffold one WXT MV3 project for Firefox and Chrome. A toolbar click makes the content script extract Repo links and the background fetch GitHub signals in GraphQL batches. The pure classifier turns them into plain placeholder markers beside each link. An options page saves the PAT.

## Boundaries & Constraints

**Always:** INV-1 GraphQL `query` only and REST `GET` only. INV-2 PAT in `storage.local` only, read by the background only, sent only to `https://api.github.com`. INV-3 the content script adds only `data-ala` nodes and `ala-` classes and never removes original entries. Follow AD-1 to AD-8: only `background.ts` and `lib/github.ts` call `fetch` (AD-3); `classify` is pure with a settings snapshot per run (AD-8); "last commit" is `defaultBranchRef.target.committedDate` (AD-5); one codebase, MV3 on both browsers, plain DOM (AD-7). Use the pinned stack from the Technical Design.

**Never:** Injected Analyze button, summary bar, hover detail, dead-entry display, threshold settings, contributor count (S2/S3). Final marker visuals (OQ-5). Any UI framework. Caching. Telemetry. `storage.sync`.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| REQ-05, REQ-08 | GitHub README | Repo, file, user, issue, external links | Repo and file links give RepoRefs; the others are "not analyzed" | No error expected |
| REQ-06 | Off-GitHub page | Nav links and repo links | Only repo links are marked | No error expected |
| REQ-07 | Duplicate repo | One repo linked 3 times | One fetch; 3 markers | No error expected |
| REQ-11–REQ-15 | Classification | Archived recent repo; commits at 3, 3.1, 9, 9.1 months; stars 99, 100, 1000, 1001 | dead; healthy, aging, aging, dead; niche, known, known, popular | No error expected |
| REQ-04 | No PAT | Click with no saved PAT | Message with options link | No request sent |
| REQ-21 | Missing repo | GraphQL `NOT_FOUND` and REST 404 | Entries "unknown" | Marked unknown, run continues |
| REQ-21 | Empty repo | `defaultBranchRef` null | Health "unknown", popularity shown | No error expected |
| REQ-22 | Rate limit | 403 with `x-ratelimit-remaining: 0` after batch 1 | Batch 1 markers kept; rest "unknown" | Stop new batches |
| REQ-23 | Renamed repo | REST 301 to a new name | Signals of the new repo shown | See OQ-7 |
| REQ-24 | Bad token | HTTP 401 | Run stops; error with options link | Markers shown stay |
| REQ-25 | Re-run | Run twice on same page | One marker per link | Old `data-ala` nodes removed first |
| REQ-26 | No repos | Zero Repo links | "No GitHub repos found" | No request sent |
| INV-1 | Request audit | Every request the client builds | No `mutation`; REST only GET | Test fails otherwise |
| INV-2 | Token audit | Every request carrying the PAT | Host `api.github.com`; PAT in `storage.local` only | Test fails otherwise |
| INV-3 | Page integrity | Page before and after a run | Same original entries present | Test fails otherwise |

</frozen-after-approval>

## Code Map

Greenfield: the repo holds only `README.md` and BMad tooling. Node 26, npm 11, pnpm available. No git-tracked source to reuse. Layout from the Technical Design, section Codebase grounding:

- `package.json`, `wxt.config.ts`, `tsconfig.json`, `vitest.config.ts` -- project scaffold; `wxt build -b firefox --mv3` and `wxt build -b chrome`; permissions `storage`, `activeTab`, `scripting`; host permission `https://api.github.com/*`; static content script on `https://github.com/*`
- `lib/messages.ts` -- RepoRef, HealthSignals, RepoResult, Verdict, Settings, port messages (copy types from the Technical Design, section Story seam contracts)
- `lib/extract.ts` -- links to RepoRef, reserved-path deny-list, README scope on github.com
- `lib/classify.ts` -- pure `classify(signals, settings, now)`
- `lib/github.ts` -- GraphQL batch client (50 per batch, 3 in flight), REST rename check, error mapping
- `lib/settings.ts` -- read and write `ala:settings` in `storage.local`
- `entrypoints/background.ts` -- toolbar click, token gate, run orchestration, injection off GitHub
- `entrypoints/github.content.ts` -- DOM work: extract, markers, progress, messages
- `entrypoints/options/` -- plain HTML + TS PAT field (save and clear)
- `tests/fixtures/` and `lib/*.test.ts` -- Vitest + happy-dom

## Tasks & Acceptance

**Execution:**
- [x] `package.json`, `wxt.config.ts`, `tsconfig.json`, `vitest.config.ts`, `.gitignore` -- scaffold WXT 0.21.5, TypeScript strict, Vitest, happy-dom; pin versions from the Technical Design -- AD-7
- [x] `lib/messages.ts` -- shared types and message unions -- seam contracts
- [x] `lib/classify.ts` + test -- pure classifier with band edges -- REQ-11 to REQ-15
- [x] `lib/extract.ts` + test + fixtures -- RepoRef extraction, deny-list, scopes, "not analyzed" -- REQ-05, REQ-06, REQ-08
- [x] `lib/github.ts` + test -- batched GraphQL query, per-alias errors, 401, rate limit, rename check, retry once -- REQ-10, REQ-21 to REQ-24, INV-1, INV-2
- [x] `lib/settings.ts`, `entrypoints/options/` -- PAT save and clear -- REQ-27, INV-2
- [x] `entrypoints/background.ts` -- toolbar click, token gate, run state machine, port messaging, abort on disconnect, injection off GitHub -- REQ-02, REQ-03, REQ-04, REQ-09
- [x] `entrypoints/github.content.ts` -- remove old marks, extract, dedupe, placeholder markers, progress, no-repos and error messages -- REQ-07, REQ-09, REQ-16, REQ-17, REQ-25, REQ-26, INV-3
- [x] Both builds -- run `wxt build` for Firefox MV3 and Chrome and fix manifest issues -- REQ-29

**Acceptance Criteria:**
- REQ-02, REQ-03: WHEN the user clicks the toolbar icon, the system shall start a run on the active tab, and shall start no run otherwise.
- REQ-09: WHILE a run is active, the system shall show "<done> / <total>".
- REQ-27: WHEN the user saves or clears the PAT on the options page, the system shall persist or remove it in `storage.local`.
- REQ-29: WHEN `wxt build` runs for Firefox (MV3) and Chrome, the system shall produce loadable builds. Person-done: install both and run the journey.
- REQ-30 (OKR-1): WHEN the user analyzes `ottosulin/awesome-ai-security` with a valid PAT, the system shall mark all repo links within 60 s. Person-done: timed manual run in both browsers, plus a timed second 300-entry list off github.com (high-risk note).

## Implementation Notes

- OQ-7: tested live; GraphQL resolves `facebook/flux` to `facebookarchive/flux`, so there is no REST rename check.
- Added a `settings` port message (PAT stripped) so the classifier runs in the content script without the PAT.
- OQ-6 not yet checked; a Firefox install is needed.

## Plan Change Log

## Review Triage Log

Pass 1 (quick): 1 low patched, 1 deferred, rest false or rejected.

| Verdict | Route | Finding | Evidence |
|---|---|---|---|
| low | patch | `clearMarks` mutates `classList` while iterating | Fixed by iterating a copy. |
| medium (unverified) | defer | REQ-23 has no automated test | Behavior checked live (OQ-7): GraphQL follows renames, so the REST check was dropped. |
| false | - | No REST path (REQ-23/INV-1) | Dropped on purpose after OQ-7; every request is a GraphQL query POST, tested. |
| false | - | `inject.content.ts` empty `matches` may fail build | Both builds succeed. |
| false/low | rejected | Double-run, deny-list, README fallback, vitest include, error-kind granularity | Matches plan, or the guard costs more than the unlikely defect. |
| maybe-false | defer | REQ-29/REQ-30 timing and installs | Person-done, not checkable by inspection. |

## Design Notes

- OQ-7: before building the REST rename check, test whether GraphQL `repository(owner, name)` resolves a renamed repo directly. If it does, drop the REST check.
- OQ-6: verify the Firefox MV3 host-permission prompt at the first Firefox install. If needed, add a "Grant access" button on the options page that calls `permissions.request`.
- Marker placeholder: a plain `<span data-ala>` with text such as `healthy · popular`, `unknown`, or `not analyzed`. Visuals come in S2.

## Verification

**Commands:**
- `pnpm vitest run` -- expected: all unit tests pass
- `pnpm tsc --noEmit` -- expected: no type errors
- `pnpm wxt build -b firefox --mv3 && pnpm wxt build -b chrome` -- expected: both builds succeed

**Manual checks (if no CLI):**
- Install both builds with a saved PAT, click the toolbar icon on `github.com/ottosulin/awesome-ai-security`: progress counts up and every repo link gets markers within 60 s.
