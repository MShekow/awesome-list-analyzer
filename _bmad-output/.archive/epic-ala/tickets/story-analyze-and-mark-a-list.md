---
id: 1
type: story
title: "Analyze and mark a list"
parent: epic-ala
covers: [REQ-02, REQ-03, REQ-04, REQ-05, REQ-06, REQ-07, REQ-08, REQ-09, REQ-10, REQ-11, REQ-12, REQ-13, REQ-14, REQ-15, REQ-16, REQ-17, REQ-21, REQ-22, REQ-23, REQ-24, REQ-25, REQ-26, REQ-27, REQ-29, REQ-30]
okrs: [OKR-1]
invariants: [INV-1, INV-2, INV-3]
context: [_bmad-output/epic-ala/arch-epic-ala/arch-epic-ala.md, _bmad-output/epic-ala/prd-epic-ala/prd-epic-ala.md]
after: []
refined: true
hitl: true
risk: high
---

# Analyze and mark a list

## Description

The user clicks the ALA toolbar icon on any awesome-list page and sees live progress, then a health and a popularity marker beside each repo link. Failures show "unknown". This story sets up the WXT project, the options page with a PAT field, and the Firefox and Chrome builds. A person creates a GitHub PAT and runs the journey in both browsers.

## Requirements

**Trigger and token**
- **REQ-02 — Toolbar trigger:** WHEN the user clicks the ALA toolbar icon, ALA shall start an Analysis run on the active tab.
- **REQ-03 — Explicit start only:** ALA shall start an Analysis run only after the user clicks the toolbar icon.
- **REQ-27 (PAT field) — Save token:** ALA shall let the user save and clear the PAT on the options page.
- **REQ-04 — Token gate:** IF no PAT is saved, THEN ALA shall show a message linking to the options page instead of starting the run.

**Extraction**
- **REQ-05 — GitHub scope:** WHILE the page is on github.com, ALA shall extract Repo links from the README only.
- **REQ-06 — Off-GitHub scope:** WHILE the page is not on github.com, ALA shall extract Repo links from all links on the page.
- **REQ-07 — One fetch per repo:** ALA shall fetch Health signals once per unique repo.
- **REQ-07 — Mark all occurrences:** ALA shall mark every Entry that links to a fetched repo.
- **REQ-08 — Not analyzed:** WHILE the page is on github.com, ALA shall mark each README link that is not a Repo link as "not analyzed".
- **REQ-26 — No repos:** IF a page contains zero Repo links, THEN ALA shall show the message "No GitHub repos found".

**Analysis**
- **REQ-09 — Progress counts:** WHILE an Analysis run is active, ALA shall show progress as "<repos done> / <repos total>".
- **REQ-10 — Health signals:** ALA shall fetch last commit date, stars, archived flag, open issues, open PRs, and latest release for each repo.
- **REQ-11 — Archived is dead:** IF a repo is archived, THEN ALA shall assign the Health class "dead".
- **REQ-12 — Healthy:** ALA shall assign "healthy" to a non-archived repo whose last commit is at most 3 months old.
- **REQ-13 — Aging:** ALA shall assign "aging" to a non-archived repo whose last commit is more than 3 and at most 9 months old.
- **REQ-14 — Dead by age:** ALA shall assign "dead" to a repo whose last commit is more than 9 months old.
- **REQ-15 — Popularity bands:** ALA shall assign "niche" below 100 stars, "known" from 100 to 1,000, and "popular" above 1,000.
- **REQ-16 — Health marker:** ALA shall show the Health class marker next to each analyzed Repo link.
- **REQ-17 — Popularity marker:** ALA shall show the popularity marker next to each analyzed Repo link.

**Failures**
- **REQ-21 — Unknown repo:** IF ALA cannot fetch Health signals for a repo, THEN ALA shall mark that repo's Entries "unknown".
- **REQ-21 — Empty repo:** IF a repo has no default branch, THEN ALA shall assign Health class "unknown" and still show popularity.
- **REQ-22 — Rate limit:** IF the GitHub API rate limit is reached during a run, THEN ALA shall mark all unfetched repos "unknown".
- **REQ-22 — Keep results:** IF the rate limit is reached during a run, THEN ALA shall keep the markers already shown.
- **REQ-23 — Renamed repo:** IF the GitHub API reports a repo as moved, THEN ALA shall analyze the new repo location.
- **REQ-24 — Bad token:** IF the GitHub API rejects the PAT, THEN ALA shall stop the run.
- **REQ-24 — Bad token message:** IF the GitHub API rejects the PAT, THEN ALA shall show an error linking to the options page.
- **REQ-25 — Re-run:** WHEN the user starts a run on an analyzed page, ALA shall replace all previous markers with the new results.

**Platforms and speed**
- **REQ-29 — Browsers:** ALA shall install and run this journey on current Firefox and current Chrome releases.
- **REQ-30 (OKR-1) — Run duration:** WHEN the user analyzes a page with 300 Repo links and a valid PAT, ALA shall complete the run within 60 seconds.

## Invariants & Boundaries

- Binding invariants: `INV-1` (read-only access), `INV-2` (token stays local), `INV-3` (original content preserved)
- Binding decisions: AD-1 to AD-8 in the Technical Design.
- Markers are plain placeholders; final visuals come in S2 from Sally's `ux-epic`.
- Not in this story: injected button, summary bar, hover detail, dead-entry display, threshold settings, contributor count.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| REQ-05, REQ-08 | Fixture github.com README with repo, user, issue, file, and external links | Repo and file links give RepoRefs; user, issue, and external links are "not analyzed" | Vitest + happy-dom |
| REQ-06 | Fixture non-GitHub page with nav links and repo links | Only repo links are marked; nav links get no marker | Vitest + happy-dom |
| REQ-07 | Same repo linked 3 times | One fetch; 3 markers | Unit test |
| REQ-11–REQ-15 | Archived recent repo; commits at 3, 3.1, 9, 9.1 months; stars 99, 100, 1000, 1001 | dead; healthy, aging, aging, dead; niche, known, known, popular | Unit test on `classify` |
| REQ-04 | No PAT saved | Message with options link; no request sent | Unit test |
| REQ-21 | GraphQL `NOT_FOUND` and REST 404 | Entry "unknown" | Mocked fetch test |
| REQ-22 | 403 with `x-ratelimit-remaining: 0` after batch 1 | Batch 1 markers kept; rest "unknown" | Mocked fetch test |
| REQ-23 | REST 301 to new name | Signals of new repo shown | Mocked fetch test |
| REQ-24 | HTTP 401 | Run stops; error with options link | Mocked fetch test |
| REQ-25 | Run twice on same page | One marker per link | Unit test |
| REQ-26 | Page with zero repo links | "No GitHub repos found" | Unit test |
| INV-1 | Every request the client builds | No `mutation`; REST only GET | Unit test |
| INV-2 | Every request carrying the PAT | Host is `api.github.com`; PAT in `storage.local` only | Unit test |
| INV-3 | Page before and after a run | Same original entries present | Unit test |
| REQ-29, REQ-30 | `ottosulin/awesome-ai-security` with valid PAT, Firefox and Chrome | All repo links marked within 60 s | Manual, timed |

Verify: In Firefox and Chrome, with a saved PAT, click the toolbar icon on `github.com/ottosulin/awesome-ai-security`; progress counts up and every repo link gets markers within 60 seconds.

## References

- parent — _bmad-output/epic-ala/epic-ala.md, section Requirements
- prd — _bmad-output/epic-ala/prd-epic-ala/prd-epic-ala.md, section Rules, edge cases and failure modes
- architecture — _bmad-output/epic-ala/arch-epic-ala/arch-epic-ala.md, sections Story seam contracts, Component and state flows, Invariants and decisions (AD-1 to AD-8)

## Notes

- Decision (2026-12-04): Placeholder markers in this story; final visuals in S2.
- Open question: OQ-6 — Firefox MV3 may need an in-options "Grant access" button for `api.github.com`; settle during the first Firefox install.
- Open question: OQ-7 — test whether GraphQL resolves a renamed repo directly before building the REST rename check.
- High risk: beyond the criteria, also time a second 300-entry list off github.com to confirm the 60 s bound holds there.
