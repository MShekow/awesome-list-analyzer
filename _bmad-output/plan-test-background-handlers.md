---
title: 'Extract and test background message handlers'
type: refactor
ticket: ''
created: '2026-12-08'
status: built
baseline_revision: '212dd0b0f37cc16b0f1924a6727e2eb32bf0c286'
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

**Traces:** INV-1, INV-2

**Problem:** `entrypoints/background.ts` holds the PAT and the sender, key-validation, no-token and abort logic, and nothing tests it. A regression could leak the PAT to a content script or let a web page trigger PAT-backed requests.

**Approach:** Move the three handlers into `lib/background.ts` as `createBackgroundHandlers(deps)` with the browser API, `readSettings`, `fetchContributors` and `runAnalysis` injected. `background.ts` only wires them to the real browser. Unit-test the handlers in `lib/` with fakes.

## Boundaries & Constraints

**Always:** Behavior is unchanged, with one decision: contributor keys whose owner or name is `.` or `..` are rejected (answered at review). Only the background calls GitHub; the PAT never leaves it except to `api.github.com` (INV-1, INV-2). `lib/background.ts` must not import `wxt/browser` or `lib/settings`, so tests need no browser shim.

**Never:** Test or restructure `options/main.ts` or the content scripts. Add a browser-level e2e harness. Change `lib/github.ts`, `lib/sender.ts` or message types. Create branches or push.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| INV-2 | open-settings, content-script sender | valid sender | `openOptionsPage` called | none |
| INV-2 | open-settings, foreign sender | sender without tab or other id | not called | silently ignored |
| INV-1 | contributors, foreign sender | invalid sender | `{count: null}`, no read of settings, no fetch | none |
| INV-1 | contributors, no PAT | `pat: null` | `{count: null}`, no fetch | none |
| INV-1 | contributors, bad key | `key` like `a/b/c`, `../x`, `a b/c` | `{count: null}`, no fetch | none |
| INV-1 | contributors, good key and PAT | `owner/repo`, PAT set | `fetchContributors(key, pat)` result returned; listener returns `true` | fetch rejection gives `{count: null}` |
| INV-2 | start, no PAT | `pat: null` | `{type:'error', kind:'no-token'}`; no `runAnalysis` | none |
| INV-2 | start, PAT set | settings with pat | first message is `settings` without `pat`; PAT passed only to `runAnalysis` | none |
| INV-2 | start, bad token | `runAnalysis` returns `bad-token` | `error` `bad-token`, no `end` | none |
| INV-2 | start, done | `runAnalysis` returns done | `end` with `rateLimited` and numeric `durationMs` | `runAnalysis` rejection sends nothing more |
| INV-2 | wrong port name or non-start message | other port or type | no listeners, no work | none |
| INV-2 | disconnect mid-run | port disconnects | signal aborted; later messages not posted | none |
| INV-2 | action click on github.com | tab url github.com | `sendMessage({type:'run'})`; no inject when it succeeds | on failure, inject `/content-scripts/inject.js` |
| INV-2 | action click elsewhere or no tab id | other host / invalid url / no id | inject only / nothing | inject failure swallowed |

</frozen-after-approval>

## Code Map

- `entrypoints/background.ts` -- current logic; becomes thin wiring (`defineBackground` stays here).
- `lib/sender.ts` -- `isContentScriptSender`; reuse as-is.
- `lib/github.ts` -- `fetchContributors`, `runAnalysis(keys, token, handlers, {signal})` signatures; inject, do not edit.
- `lib/messages.ts` -- `RuntimeMessage`, `ClientMessage`, `ServerMessage`, `ContributorsResponse`, `PORT_NAME`, `Settings`; reuse.
- `lib/sender.test.ts`, `lib/github.test.ts` -- test style (vitest, fakes, happy-dom env).
- `AGENTS.md`, `README.md` -- the "no automated tests in entrypoints" line; update if README mentions it.

## Tasks & Acceptance

**Execution:**
- [x] `lib/background.ts` -- new `createBackgroundHandlers(deps)` returning `onActionClicked`, `onMessage`, `onConnect`, moved verbatim from `background.ts` -- makes the logic testable
- [x] `entrypoints/background.ts` -- build deps from `browser`, `readSettings`, `fetchContributors`, `runAnalysis`; register the three handlers -- keep entrypoint thin
- [x] `lib/background.test.ts` -- cover every matrix row with fakes -- locks INV-1 and INV-2 behavior
- [x] `AGENTS.md` -- reword the "entrypoints has no automated tests" line to say entrypoints are thin wiring and logic lives in `lib/`; adjust `README.md` only if it makes the same claim

**Acceptance Criteria:**
- INV-2: WHEN a `start` message arrives, the `settings` message sent to the content script shall not contain a `pat` property.
- INV-1: WHEN the suite runs, no test shall hit the network or a real browser API.
- WHEN `pnpm test` and `pnpm typecheck` run, both shall pass, and `pnpm build` shall succeed.

## Implementation Notes

## Plan Change Log

## Review Triage Log

| Verdict | Route | Evidence |
|---------|-------|----------|
| medium | intent_gap | The matrix row for a bad key lists `../x` as rejected, but the regex accepts it and the plan also says behavior is unchanged. `new URL('https://api.github.com/repos/../x/contributors')` normalizes to `/x/contributors`, so a GET with the PAT goes to a different `api.github.com` path. It stays read-only and on the same origin (INV-1, INV-2 hold). The plan contradicts itself, so I can't pick a reading. |
| low | rejected | The `as unknown` and `as any` casts in the tests hide possible mismatches with the real dependency signatures. No defect shown, and a cleaner fix would add complexity. No test touches the network or a browser. |

## Design Notes

Deps shape (minimal, structurally typed so tests pass plain fakes):

```ts
type Deps = {
  extensionId: string | undefined;
  openOptionsPage(): void;
  sendToTab(tabId: number, m: RuntimeMessage): Promise<unknown>;
  injectScript(tabId: number): Promise<unknown>;
  readSettings(): Promise<Settings>;
  fetchContributors: typeof fetchContributors;
  runAnalysis: typeof runAnalysis;
  now?(): number;
};
```

`onMessage(m, sender, sendResponse)` keeps the `return true` for the async `contributors` path.

## Verification

**Commands:**
- `pnpm test` -- expected: all tests pass, including `lib/background.test.ts`
- `pnpm typecheck` -- expected: no errors
- `pnpm build` -- expected: firefox and chrome builds succeed

**Manual checks:**
- Load `.output/chrome-mv3`, open an awesome-list page, click the toolbar icon and confirm results appear and the options page opens from the page button.
