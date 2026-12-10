---
title: 'Toplist descriptions empty when the repo link is wrapped in bold/inline markup'
type: bugfix
ticket: ''
created: '2026-12-10'
status: built
baseline_revision: 'f06cea0bab1eaf7dbf4c023060ea3880b4941622'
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

**Problem:** On pages like `github.com/Iheanacho-ai/awesome-observability`, entries written as `**[Name](url)** - description` render as `<li><strong><a>…</a></strong> - description</li>`. `entryDescription` only reads siblings of the `<a>`, so it finds nothing and the Toplist shows `–` for most repos.

**Approach:** Make `entryDescription` continue past inline wrappers (such as `<strong>`, `<em>`, `<code>`) that contain the link, reading the text that follows the wrapper inside the same list item. Keep stopping at the next link or a nested list.

Success signal: for `<li><strong><a>x</a></strong> - A thing.</li>` the description is `A thing.`; existing cases are unchanged.

</frozen-after-approval>

## Implementation Notes

Small single-function fix plus tests, so oneshot. Files: `lib/extract.ts`, `lib/extract.test.ts`.

## Verification

**Commands:**
- `pnpm test` -- expected: all pass
- `pnpm typecheck` -- expected: no errors

## Review Triage Log

- Doc comment separated from `entryDescription` by the new constant (low): real, patched.
- Following link wrapped in `<strong>`/`<em>` not stopping the scan (medium): real and more likely with bold-name entries, patched with a descendant check and a test.
- Redundant `closest('li')` guard in the climb (low): patched by removing it.
- Other wrappers (`sup`, `sub`, `kbd`, `ins`, `small`) not climbed (low): rare in list entries; rejected.
