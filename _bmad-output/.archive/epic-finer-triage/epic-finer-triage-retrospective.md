---
epic: epic-finer-triage
date: 2026-12-08
verdict: accepted-with-open-items
criteria: declared
headless: false
---

# Retrospective: Finer triage

## Epic summary

- Epic: [epic-finer-triage.md](epic-finer-triage.md). No `pending_tickets`; the user gave no going-in concerns.
- Tickets: 1 "Five star levels and per-level settings rows" (`done`); 2 "Entry hiding and a Settings link in the status bar" (`built`, not yet marked done).
- Ranges (from plan `baseline_revision`): story 1 `7850237..0a7cfc9` (5 commits, recorded baseline, end inferred at the story 2 baseline); story 2 `0a7cfc9..HEAD` (3 commits: `77929fa` feat, `327403e` select alignment fix, `afb1161` disabled-picker tooltip; the last two came from user feedback after the plan closed).
- `tickets.py trace`: clean. All REQ-01 to REQ-24 covered, INV-1 to INV-3 declared, no OKRs set, no missing plan IDs or context.
- Evidence read: epic file, both story files, both plans (Review Triage Logs, Design Notes, Verification), commit log, `git diff --stat 7850237 HEAD` (19 files, +768/−213), `lib/hiding.ts`, `lib/page.ts`, `entrypoints/background.ts`.
- Missing: session logs (process lessons skipped), run folders (none), UX/architecture documents (epic chose none).

## Findings

Aggregate views, scoped to the 19-file diff; no deterministic duplication or fan-out scripts were run.

1. **Spec-to-implementation, REQ-15 to REQ-24 (accept).** Matches the story: `entryMode` ([lib/hiding.ts](../../lib/hiding.ts)) applies strongest-wins and the three directions, `normalizeHiding` supplies defaults (REQ-21), and `page.ts` re-applies on storage change (REQ-23). Source: `lib/hiding.test.ts`, `lib/page.test.ts`.
2. **Unplanned scope after the plan closed (accept).** Commits `327403e` and `afb1161` changed the options page after review (alignment, tooltip on a wrapper span because disabled controls often show no native tooltip). Neither touches an invariant. They are recorded here, not in the plan.
3. **`open-settings` still has no sender check (defer).** [entrypoints/background.ts:28](../../entrypoints/background.ts) opens the options page for any runtime message. The status-bar link adds a second sender of that message. Harm is low (it only opens the options page). This carries forward the prior epic's open item.
4. **Test gaps the story 2 review rejected as low (defer).** No test for a non-repo link protecting a shared `li`, none for hiding on the no-repos page, and the REQ-20 test asserts only that some entry got `.ala-hidden` (`lib/page.test.ts`, Review Triage Log in the story 2 plan).
5. **Brief un-hide at run start (accept).** `page.ts` resets `hiding` to defaults when a run starts, so hidden not-analyzed links reappear until the `settings` message arrives. Cosmetic.
6. **One invalid stored hiding field resets all three rules (accept).** `normalizeHiding` in `lib/hiding.ts`. Meets the plan; the extension was never released.
7. **README drift (fixed).** The review caught a stale "dead-entry display" in the Settings bullet; fixed in `77929fa`. README now matches REQ-15 to REQ-24.

## Behavior verification

Not exercised in a browser by this run. In-tree evidence: `pnpm test` 75/75 (includes the INV-1 and INV-2 tests in `lib/github.test.ts` and `lib/manifest.test.ts`), `pnpm typecheck` clean, `pnpm build` succeeds. The user reported the options-page alignment and tooltip working in a browser; nothing else was recorded.

## Previous-retro follow-through

Previous retro: [epic-ala-retrospective.md](../.archive/epic-ala/epic-ala-retrospective.md) (archived).

- Item 3, apply the sender check to `open-settings` (dev, low): not landed. `background.ts:28` is unchanged.
- Item 4, commit-convention check in the build step (user): no evidence found. All commits here use conventional prefixes.
- Items 1, 2, 5 (OKR times, closing epic-ala, OQ-6/OQ-7): no evidence found; epic-ala sits in `.archive/`, which suggests it was closed.

## Action items

1. Mark ticket 2 done and close the epic. Done: ticket marked in `852b026`, epic archived.
2. Run the Done-when browser checks. Done: the user reported the link and hiding working in a browser.
3. Add the sender check on `open-settings`. Done in `cb3f059`.
4. Add the three missing tests from finding 4. Done in `cb3f059`.
5. Process lesson: have the plan or review record post-review polish commits, so the diff range matches what shipped. Owner: user. Proposed.

## Decision records

None proposed. "Strongest wins", "popularity applies at or below the chosen level" and "no migration of 3-level settings" are already recorded as Decisions in the epic file's Notes, and none is hard to reverse.

## Acceptance verdict

**accepted-with-open-items** (criteria: declared).

- Every ticket is finished (`built` or `done`); `trace` is clean; all 24 REQs and INV-1 to INV-3 are covered; tests, typecheck and build pass.
- `Done when`: the first two items (story 1) and the `pnpm test` / `pnpm typecheck` item are backed by tests. The hiding item (REQ-19, REQ-23, INV-3) is backed by `lib/page.test.ts`. The Firefox and Chrome link check (REQ-24) is covered by a unit test for presence but has no recorded browser run.
- Open items: action items 2 to 4.

## Open questions

- Was the status-bar Settings link click checked in both Firefox and Chrome? Only the options-page alignment and tooltip are reported.
- Is the `open-settings` sender gap accepted for now?
