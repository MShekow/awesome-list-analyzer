---
epic: epic-ala
date: 2026-12-07
verdict: accepted-with-open-items
criteria: declared
headless: false
---

# Retrospective: Awesome-List Analyzer (ALA)

## Epic summary

| Ticket | Title | Status | State | Plan range |
| --- | --- | --- | --- | --- |
| 1 | Analyze and mark a list | built | review | `9acfd07..b08f898` (recorded baseline `9acfd07`) |
| 2 | Triage the results | built | review | `b08f898..975fe05` |
| 3 | Tune the verdict | built | review | `975fe05..HEAD` (inferred; includes post-build fixes `2aacce1`, `252bd00`, `6bee0d6`, `0f038d4`) |

- `pending_tickets`: none. All three tickets are `built`; none is `done` yet. Closing is Sofia's step.
- `tickets.py trace`: clean. All 31 REQs covered, no dangling INV, OKR-1 mapped to REQ-30 and REQ-31 (stories 1, 2), all plans linked.
- Evidence available: epic file, tickets.toml, 3 story files, 3 plans, PRD, architecture, UX run, 3 walkthroughs with logs, git history, test run and build.
- Evidence missing: session logs (process-lesson analysis skipped), previous retrospective (none, first epic).
- Ranges are contiguous plan-baseline spans. Commit subjects rarely name a story, so the range is the attribution.

## Findings

### Spec-to-implementation reconciliation
- **INV-1 / INV-2 test: met.** `lib/github.test.ts:44` pins POST-only GraphQL to `api.github.com` with no mutation. `lib/github.test.ts:96` pins the contributors GET. `lib/manifest.test.ts:9` pins `api.github.com` as the only host permission. Disposition: accept.
- **INV-3: met.** `lib/page.test.ts` "originals kept" and the display-mode test compare original anchors and `li` counts. Disposition: accept.
- **REQ-23 renamed repo: closed after build.** The S1 plan deferred a test. Commit `6bee0d6` added it. Disposition: accept.
- **REQ-18 hover vs AD-6:** contributors load on hover via a background REST GET, as the architecture says. Disposition: accept.

### Diff-scope findings (from plan triage logs and post-build work)
- **Nested-list dead targeting** (S2 plan, Review Triage Log). Closed by `2aacce1`, with a test in `lib/page.test.ts`. Disposition: accept.
- **Contributors sender check** (S2 plan, Review Triage Log). Closed by `252bd00` (`lib/sender.ts`). Disposition: accept.
- **Residual cross-ticket gap:** the sender check covers `contributors` only. The `open-settings` handler in `entrypoints/background.ts` still accepts any sender. Impact is low (it opens the options page). Disposition: defer.
- **Low review findings rejected in S3** (`labelToInput` duplicating `LABELS`, uncaught failed `writeSettings`, `toInt` accepting huge digit strings, uneven `it.each` coverage). Source: S3 plan, Review Triage Log. Disposition: accept as-is.

### Aggregate views
- **Size growth:** `lib/page.ts` is the largest source file at 329 lines, about 60 of them an inline CSS string. `lib/github.ts` is 179 lines. No god-class. Disposition: accept. Watch `lib/page.ts` if more UI lands.
- **Duplication:** `addSignals` is attached to both the health pill and the popularity pill in `lib/page.ts`, and each attaches its own hover handlers. The shared `contributors` cache bounds the cost. Disposition: accept.
- **Architecture delta:** background owns network and the PAT, the content script owns DOM, and modules are leaf-level with no cycles (AD-3). Scope: inspected the import structure by hand, no dependency tool run.
- **Pattern divergence:** commit-message convention drifted once (the post-build fixes were first committed without a conventional prefix) and was corrected before the retro. No code divergence found.

## Behavior verification

- Run in this retro: `vitest run` gave 52 passed in 8 files. `wxt build` succeeded for Firefox MV3 and Chrome.
- Reported by the user as done and not re-observed in this retro: installs in Firefox and Chrome, OQ-6 permission prompt, timed 60 s run on `ottosulin/awesome-ai-security`, off-GitHub 300-entry list, OKR-1 self-timing on three lists, Settings threshold check, UJ-1 to UJ-4 in both browsers, final marker visuals (OQ-5), signed Firefox build installed by a colleague.
- Not exercised by me: the live flows above. These checks rest on the user's statement. The OKR-1 measured times are not recorded in any file in the tree.

## Previous-retro follow-through

No previous retrospective exists. This is the first epic, so there was nothing to follow through on.

## Action items

1. **Record the OKR-1 measured times and the signed `.xpi` result in `epic-ala.md` Notes.** Owner: user, through Sofia (`bmad-agent-po`). Spec reconciliation, proposed. The epic's Done when depends on these person-run results and no file holds them.
2. **Close the epic.** Mark tickets 1 to 3 done and the epic done. Owner: Sofia, confirmed by the user. Proposed.
3. **Optional: apply the sender check to `open-settings` too.** Owner: dev (Amelia). Proposed remediation, low priority.
4. **Process lesson:** put the commit-convention check into the build step so post-build fixes don't need rewording. Owner: user. Proposed.
5. **Resolve OQ-6 and OQ-7 in `epic-ala.md`.** Both are still listed as open, but the OQ-7 result (GraphQL follows renames) is recorded in the S1 plan, and the user reports the OQ-6 prompt check done. Owner: Sofia. Spec reconciliation, proposed.

## Decision records

None proposed. The notable decisions (GraphQL-only, no REST rename check after the OQ-7 result, PAT in local storage, background owns network) are already recorded as AD-1 to AD-9 in `arch-epic-ala/arch-epic-ala.md`, and the OQ-7 outcome sits in the S1 plan's review log. No ADR files written.

## Acceptance verdict

**accepted-with-open-items** (criteria: declared).

- Every `Done when` item is backed by evidence: the 60 s run, OKR-1 at or below 2 minutes, UJ-1 to UJ-4 in both browsers, the INV-1/INV-2 test, the INV-3 check and the signed build. The first, second, third and last are the user's report, not in-tree evidence.
- All 31 REQs are covered, `trace` is clean, tests and builds pass, and no ticket is unfinished.
- Open items: the `open-settings` sender gap (low), the unrecorded person-done results, and the stale OQ-6/OQ-7 entries.

## Open questions

- What were the three OKR-1 self-times? They decide whether the epic reached the Good or the Excellent band, and no file records them.
- Is the `open-settings` sender gap worth closing, or is it accepted?

