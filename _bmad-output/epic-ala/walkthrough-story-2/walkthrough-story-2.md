# Walkthrough: Story 2, Triage the results

Target: commit `f605ae6` (`feat: triage the results`). Current block: 4.

- [x] **1. Intent** — done (live-tested, fixes committed)
- [x] **2. Broad strokes** — done
- [x] **3. Pills and hover cards** — done
- [ ] **4. Summary bar** — current
- [ ] **5. Dead-entry display** — unvisited
- [ ] **6. Analyze button** — unvisited
- [ ] **7. Periphery** — unvisited

## 1. Intent

Source: the plan's frozen intent, [plan](../tickets/story-triage-the-results-plan.md).

**Problem:** S1 shows plain text markers and a floating status box. The user cannot start a run from the page, see signals on hover, read a run summary, or hide dead entries.

**Approach:** Replace the placeholder markers with the designed pills and hover cards, add an injected Analyze button and inline summary bar, and add a dead-entry display mode applied live.

## 2. Broad strokes

A run still starts in the content script and streams results from the background over a port. S2 changes how results are drawn and adds one new background request.

- [lib/page.ts](../../../lib/page.ts): `runOnPage` draws pills, cards, the bar and dead-entry classes.
- [lib/button.ts](../../../lib/button.ts): `injectButton` puts the Analyze button in `#readme`.
- [entrypoints/github.content.ts](../../../entrypoints/github.content.ts): injects the button, again on Turbo navigation.
- [lib/github.ts](../../../lib/github.ts): `fetchContributors`, called by the background on a new message.
- [entrypoints/options/index.html](../../../entrypoints/options/index.html): the display-mode select.

## 3. Pills and hover cards

Each analyzed link gets a health pill and a popularity pill, each with an icon and a word. Hovering or focusing a pill opens a card with a meaning line and the signals. The contributor count is asked from the background once per repo, because only the background may call `fetch`. The cache is module-level, so re-runs reuse it.

- [pill](../../../lib/page.ts) and [addSignals](../../../lib/page.ts) build the pill and card.
- [contributors cache](../../../lib/page.ts), sending the `contributors` message.
- [fetchContributors](../../../lib/github.ts): GET with `per_page=1`, count from the `Link` header's last page.
- [background handler](../../../entrypoints/background.ts) and [message type](../../../lib/messages.ts).

## 4. Summary bar

An inline bar replaces the floating box. While running it shows `done / total repos`. At the end it shows counts per class, unknown, not analyzed, and the duration to one decimal. A rate limit adds a separate amber line.

- [showDone](../../../lib/page.ts), inside `runOnPage`.
- [showBar and showError](../../../lib/page.ts).

## 5. Dead-entry display

Dead entries are collected as the closest `li`, else the parent. `applyDead` adds a dimmed or hidden class, and nothing is removed from the DOM. A `storage.onChanged` listener reapplies it live; the run's settings snapshot also sets the mode.

- [applyDead](../../../lib/page.ts) and [watchSettings](../../../lib/page.ts).
- [options select](../../../entrypoints/options/main.ts).

## 6. Analyze button

One button is placed in the README header, else first inside `#readme`. It is disabled and reads "Analyzing…" while a run is active. It survives `clearMarks` along with its tooltip.

- [injectButton](../../../lib/button.ts).
- [Turbo re-injection](../../../entrypoints/github.content.ts).

## 7. Periphery

- [lib/page.test.ts](../../../lib/page.test.ts), [lib/github.test.ts](../../../lib/github.test.ts): tests for each matrix row.
- [readme-header.html](../../../tests/fixtures/readme-header.html): fixture for the button.
- [deferred-work.md](../deferred-work.md): nested-`li` targeting and the sender check.
