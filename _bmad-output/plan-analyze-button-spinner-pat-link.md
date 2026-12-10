---
title: 'Analyze button on awesome repos only, spinner, PAT link in settings'
type: feature
ticket: ''
created: '2026-12-10'
status: built
baseline_revision: 'fd334c8c926f039600c6c9606d2ff22b30d3b250'
route: oneshot
route_source: auto
risk: low
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The Analyze button appears on every github.com page with a README, gives little feedback while a run takes long, and the settings page gives no help creating a token.

**Approach:**
- Inject the Analyze button only on github.com pages whose repo name (second path segment) starts with "awesome".
- While running, show a spinner inside the button to the left of the label, and change the label from "Analyzing" to "Analyzing (may take > 15 seconds)".
- Add a link for creating a personal access token at the top of the settings page.

Success signal: on `github.com/sindresorhus/awesome` the button shows; on `github.com/foo/bar` it does not; a running button shows a spinner and the new label; the settings page starts with a token-create link.

</frozen-after-approval>

## Tasks & Acceptance

- [x] `lib/button.ts` -- add repo-name gate, spinner element, new running label
- [x] `lib/page.ts` -- CSS for spinner and button layout
- [x] `lib/page.test.ts` -- cover gate, spinner, label
- [x] `entrypoints/options/index.html`, `style.css` -- PAT-create link at top
- [x] `README.md` -- document button gate, spinner, token link

## Implementation Notes

Small, mechanical change across a few files, so oneshot.

## Verification

**Commands:**
- `pnpm test` -- expected: all pass
- `pnpm typecheck` -- expected: no errors

## Review Triage Log

- Run-state listener leak after the button is removed (medium): real, patched by unsubscribing once the button is disconnected.
- Long label may wrap in narrow header (low): patched with `white-space:nowrap`.
- Case-insensitive match, sub-pages of awesome repos, reduced-motion slowdown, classic-token form with prefilled description, aria-live, test depth (low or false): intended or negligible; rejected.
- Plan bookkeeping unticked: fixed.
