---
type: epic
title: "Awesome-List Analyzer (ALA) browser extension"
okrs: [OKR-1]
invariants: [INV-1, INV-2, INV-3]
sources: [README.md, _bmad-output/epic-ala/prd-epic-ala/prd-epic-ala.md]
companions: [_bmad-output/epic-ala/prd-epic-ala/prd-epic-ala.md, _bmad-output/epic-ala/arch-epic-ala/arch-epic-ala.md]
after: []
refined: true
status: done
risk: high
---

# Awesome-List Analyzer (ALA) browser extension

## Description

A Firefox and Chrome extension. On an awesome-list page the user clicks Analyze, and ALA marks each GitHub repo entry in place with its health and popularity, so the user can skip stale projects. See the [Epic PRD](prd-epic-ala/prd-epic-ala.md) and [Technical Design](arch-epic-ala/arch-epic-ala.md).

## Outcome

Developers and researchers shortlist the 20 projects worth a look on a 300-entry awesome-list within 2 minutes (OKR-1, Good band).

## OKRs

| ID | Measure | Baseline | Passable | Good | Excellent | How Measured | Owning Stories |
| --- | --- | --- | --- | --- | --- | --- | --- |
| OKR-1 | Time to shortlist 20 projects on a 300-entry list | Not measured | ≤ 5 min | ≤ 2 min | ≤ 1 min | User self-times on three reference lists, including `ottosulin/awesome-ai-security`; run duration from the summary bar (REQ-31) | S1 (REQ-30), S2 (REQ-31) |

## Invariants

- **INV-1 — Read-only access:** ALA shall send only read requests to the GitHub API.
- **INV-2 — Token stays local:** ALA shall send the PAT only to the GitHub API.
- **INV-3 — Original content preserved:** ALA shall not delete original entries from the awesome-list page.

## Requirements

**Trigger and access**
- **REQ-01 — Injected button:** WHEN the user opens a github.com repo page that shows a README, ALA shall show an Analyze button beside the README.
- **REQ-02 — Toolbar trigger:** WHEN the user clicks the ALA toolbar icon, ALA shall start an Analysis run on the active tab.
- **REQ-03 — Explicit start only:** ALA shall start an Analysis run only after the user clicks Analyze or the toolbar icon.
- **REQ-04 — Token gate:** IF no PAT is saved, THEN ALA shall show a message linking to Settings instead of starting the Analysis run.

**Link extraction**
- **REQ-05 — GitHub scope:** WHILE the page is on github.com, ALA shall extract Repo links from the README only.
- **REQ-06 — Off-GitHub scope:** WHILE the page is not on github.com, ALA shall extract Repo links from all links on the page.
- **REQ-07 — One fetch per repo:** ALA shall fetch Health signals once per unique repo, and mark every Entry that links to that repo.
- **REQ-08 — Not analyzed:** WHILE the page is on github.com, ALA shall mark each README link that is not a Repo link as "not analyzed".

**Analysis**
- **REQ-09 — Progress counts:** WHILE an Analysis run is active, ALA shall show progress as "<repos done> / <repos total>".
- **REQ-10 — Health signals:** ALA shall fetch last commit date, stars, archived flag, open issues, open PRs, latest release, and contributor count for each repo.
- **REQ-11 — Archived is dead:** IF a repo is archived, THEN ALA shall assign the Health class "dead".
- **REQ-12 — Healthy:** ALA shall assign "healthy" to a non-archived repo whose last commit is at most 3 months old.
- **REQ-13 — Aging:** ALA shall assign "aging" to a non-archived repo whose last commit is 3 to 9 months old.
- **REQ-14 — Dead by age:** ALA shall assign "dead" to a repo whose last commit is more than 9 months old.
- **REQ-15 — Popularity bands:** ALA shall assign popularity "niche" below 100 stars, "known" from 100 to 1,000, and "popular" above 1,000.

**Display**
- **REQ-16 — Health marker:** ALA shall show the Health class marker next to each analyzed Repo link.
- **REQ-17 — Popularity marker:** ALA shall show the popularity marker next to each analyzed Repo link.
- **REQ-18 — Signal detail:** WHEN the user hovers over a marker, ALA shall show all Health signals for that repo.
- **REQ-19 — Summary bar:** WHEN an Analysis run ends, ALA shall show a summary bar with counts per Health class, "unknown", and "not analyzed".
- **REQ-20 — Dead-entry display:** ALA shall show Entries with Health class "dead" as normal, dimmed, or hidden, according to Settings.

**Failures**
- **REQ-21 — Unknown repo:** IF ALA cannot fetch Health signals for a repo, THEN ALA shall mark that repo's Entries "unknown".
- **REQ-22 — Rate limit:** IF the GitHub API rate limit is reached during an Analysis run, THEN ALA shall mark all unfetched repos "unknown".
- **REQ-23 — Renamed repo:** IF the GitHub API reports a repo as moved, THEN ALA shall analyze the new repo location.
- **REQ-24 — Bad token:** IF the GitHub API rejects the PAT, THEN ALA shall stop the Analysis run and show an error linking to Settings.
- **REQ-25 — Re-run:** WHEN the user starts an Analysis run on an analyzed page, ALA shall replace all previous markers with the new results.
- **REQ-26 — No repos:** IF a page contains zero Repo links, THEN ALA shall show the message "No GitHub repos found".

**Settings**
- **REQ-27 — Editable settings:** ALA shall let the user edit the PAT, Health class thresholds, popularity bands, and dead-entry display mode in Settings.
- **REQ-28 — When settings apply:** WHEN the user changes thresholds or bands, ALA shall use the new values from the next Analysis run.

**Platforms**
- **REQ-29 — Browsers:** ALA shall install and run the UJ-1 journey on current Firefox and current Chrome releases.

**Measurement**
- **REQ-30 (OKR-1) — Run duration:** WHEN the user analyzes a page with 300 Repo links and a valid PAT, ALA shall complete the Analysis run within 60 seconds.
- **REQ-31 (OKR-1) — Show duration:** WHEN an Analysis run ends, ALA shall show the run duration in the summary bar.

## Story Coverage Matrix

| Story | Chunky Vertical Slice | Requirements Covered | Binding Invariants | OKRs Moved |
| --- | --- | --- | --- | --- |
| **S1** | Toolbar-triggered run on any page: extract, fetch, classify, mark, failures, both browsers | REQ-02–REQ-17, REQ-21–REQ-26, REQ-27 (PAT field only), REQ-29, REQ-30 | INV-1, INV-2, INV-3 | OKR-1 |
| **S2** | Injected button, summary bar with duration, hover detail, dead-entry display | REQ-01, REQ-18, REQ-19, REQ-20, REQ-31 | INV-3 | OKR-1 |
| **S3** | Settings for thresholds, bands, display mode; signed Firefox release | REQ-27, REQ-28 | INV-2 | — |

## Done when

- On `github.com/ottosulin/awesome-ai-security`, an Analysis run with a valid PAT finishes within 60 seconds and marks every Repo link (REQ-30).
- The user self-times shortlisting on three reference lists at ≤ 2 minutes (OKR-1, Good band).
- UJ-1 to UJ-4 run end to end in current Firefox and current Chrome (REQ-29).
- A test proves the GitHub client sends no mutation and no non-GET REST request, and sends the PAT only to `api.github.com` (INV-1, INV-2).
- After a run, the page still contains every original entry (INV-3).
- A colleague installs the signed Firefox build permanently (AD-9).

## Boundaries

- Non-goal: caching previous scans (later epic).
- Non-goal: store publication.
- Non-goal: analysis of non-GitHub links.
- Non-goal: telemetry.

## References

- prd — _bmad-output/epic-ala/prd-epic-ala/prd-epic-ala.md, section Requirements
- architecture — _bmad-output/epic-ala/arch-epic-ala/arch-epic-ala.md, section Invariants and decisions

## Notes

- Decision (2026-12-04): Story split adopted verbatim from the PRD Chunky story slice map (S1–S3).
- Decision (2026-12-04): OQ-4 confirmed by the user: "not analyzed" marking applies on github.com only (REQ-08 as written).
- Decision (2026-12-04): OQ-5 — S1 ships plain placeholder markers; final marker visuals come from Sally (`ux-epic`), run by the user before S2 is built.
- Decision (2026-12-04): AD-9 signed Firefox release goes into S3 as a person-done step using the user's AMO account.
- Decision (2026-12-04): OQ-1, OQ-2, OQ-3 resolved by the Technical Design (AD-7, AD-9, AD-5).
- Open question: OQ-6 — Firefox MV3 host-permission prompt for `api.github.com`; owner Winston, verify in S1.
- Open question: OQ-7 — whether GraphQL resolves renamed repos directly; owner S1 builder, before REQ-23.
