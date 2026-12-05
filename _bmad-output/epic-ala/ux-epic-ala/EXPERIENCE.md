---
title: "Awesome-List Analyzer — Epic experience"
status: final
sources: [DESIGN.md, mockups/triage.html, ../epic-ala.md, ../prd-epic-ala/prd-epic-ala.md]
---

# Awesome-List Analyzer — Epic experience

Mockup: [triage.html](mockups/triage.html). If this file and the mockup differ, this file wins.

## Screens and IA
| Surface | Reached from | Purpose | Covers |
| --- | --- | --- | --- |
| Analyze button | github.com repo page with a README | Start a run | REQ-01 |
| Health pill | After each analyzed repo link | Show Health class | REQ-16 |
| Popularity pill | After the Health pill | Show popularity band | REQ-17 |
| Hover card | Hover or focus on any pill | Show meaning and signals | REQ-18 |
| Summary bar | Inline above the README list | Show counts and run time | REQ-19, REQ-31 |
| Dead-entry display | Whole entry line | Normal, dimmed or hidden | REQ-20 |

The options-page control for dead-entry display is a single select in story 2 (REQ-20 setting); story 3 builds the rest of the settings page (REQ-27). It changes the current page without a new run.

Non-UI: REQ-18 contributor request caching is covered by architecture AD-6.

## Key flows
**Lena shortlists a list (UJ-1).**
1. Lena hovers the Analyze button. A tooltip reads "Analyze repo health".
2. She clicks it. The button reads "Analyzing…" and is disabled. The summary bar shows "143 / 300 repos". (REQ-01)
3. Pills appear after each link, for example `garak ✓ Healthy ★★★ Popular`.
4. The run ends. The bar reads "266 analyzed", then one count pill per class, then "Done in 41.2 s". (REQ-19, REQ-31)
5. **Value moment:** she sets dead entries to hidden and scans the rest. (REQ-20)
6. Recovery: if the run stops early, see [State patterns](#state-patterns).

## State patterns
| State | What the user sees |
| --- | --- |
| Idle | Button reads "Analyze". No bar. |
| Running | Button disabled, reads "Analyzing…". Bar shows "<done> / <total> repos". |
| Done | Bar shows total analyzed, count per class, unknown, not analyzed, and duration. |
| Rate limit | Bar shows analyzed count and "Stopped after <time>". An amber line below says "GitHub rate limit reached. Repos not fetched yet are marked Unknown. Run again later." |
| No repos | Bar reads "No GitHub repos found". |
| No token | Error bar: "Add a GitHub token to analyze." with a link "Open settings". |
| Bad token | Error bar: "GitHub rejected your token." with a link "Open settings". |
| Unknown entry | Gray "? Unknown" pill. Never dimmed or hidden. |
| Not analyzed | Dashed "not analyzed" pill, on github.com only. |
| Re-run | Old pills and bar are replaced. |
| Offline or network error for one repo | That repo shows "? Unknown". The run continues. |

Keyframes for the bar: K0 Idle (no bar) → K1 Running (progress) → K2 Done, Rate limit, or Error.

Dead-entry display: normal shows all. Dimmed sets the entry to `{opacity.dimmed-entry}`. Hidden removes it from view but keeps it in the DOM (INV-3). Unknown and not-analyzed entries never change.

## Component patterns
- **Pill order:** link, Health pill, popularity pill, then the original description.
- **Hover card:** appears on hover and on keyboard focus. First line gives the meaning. Then it lists last commit, stars, open issues and PRs, latest release and contributor count.
- **Meaning lines (default thresholds):**
  - Healthy: Last commit within 3 months.
  - Aging: Last commit 3–9 months ago.
  - Dead: Archived, or last commit over 9 months ago.
  - Niche: fewer than 100 stars. Known: 100 to 1,000 stars. Popular: more than 1,000 stars.
  - The text must use the user's values once story 3 lets them change them.
- **Unknown card:** gives the reason. "GitHub rate limit was reached before this repo was fetched. Run again later." or "Repo is private, deleted, or not visible to your token."
- **Not-analyzed card:** "This link does not point to a GitHub repo, so it was skipped."
- **Analyze tooltip:** "Analyze repo health. From the Awesome-List Analyzer extension. Click to check every GitHub repo linked in this README. The extension marks each one with its health and popularity. Your original links stay on the page."

## Microcopy and accessibility
- Never show the abbreviation "ALA". Use "Awesome-List Analyzer" or "the extension".
- Do: "GitHub rejected your token." Don't: "Auth error 401."
- Every pill has an icon and a word, so color is never the only signal.
- Pills take keyboard focus. Cards open on focus and close on Escape or blur.
- The summary bar has `role="status"`. Error bars have `role="alert"`.
- The tooltip uses `aria-describedby`. Focus ring uses `{colors.accent}`.
- Text and background pairs meet 4.5:1 contrast in light and dark themes. Verify in S2.

## Open design questions
- Unknown reasons need S1 to record a cause per repo (rate limit, unreachable, not found). Owner: S2 builder with S1 code.
