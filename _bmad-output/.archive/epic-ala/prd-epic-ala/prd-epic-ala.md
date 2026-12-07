---
title: "Awesome-List Analyzer (ALA) — Epic PRD"
template: prd-epic
label: "Epic PRD"
version: 1.2.0
status: final
created: "2026-12-04"
updated: "2026-12-04"
sources: [README.md]
---
# Awesome-List Analyzer (ALA) — Epic PRD

## Table of Contents
- [Context](#context)
- [Invariants](#invariants)
- [Journeys and flows](#journeys-and-flows)
- [Requirements](#requirements)
- [Rules, edge cases and failure modes](#rules-edge-cases-and-failure-modes)
- [Instrumentation](#instrumentation)
- [Seams](#seams)
- [Chunky story slice map](#chunky-story-slice-map)
- [Open questions](#open-questions)

## Context
**Problem.** Awesome-lists on GitHub link to hundreds of projects, and many of them are stale or abandoned. Developers and researchers waste time opening dead projects to find the few worth a look.

**Who.** The author and colleagues (developers, researchers). Internal use only; no store publication. Stakes: internal.

**Capability.** On an awesome-list page, the user clicks **Analyze**. ALA shows a progress indicator, extracts the GitHub repo links from the rendered README, fetches each repo's health signals, and updates the page in place to show each entry's health. The user can adjust thresholds in Settings.

**Health signals.** Last commit date, stars, archived flag, open issues/PRs, latest release, contributor count.

**Platforms.** Firefox (required); Chromium-based browsers (desirable).

**Key result: OKR-1, time to shortlist.** On a 300-entry list, the user finds the 20 projects worth a look within 2 minutes. Bands: Passable ≤ 5 min, Good ≤ 2 min, Excellent ≤ 1 min; measured by self-timing on reference lists.

**Out of scope.** Caching previous scans (later work); store publication; analysis of non-GitHub links.

**Decisions.**
- **GitHub access:** a GitHub personal access token (PAT) is required; ALA does not analyze without one.
- **Verdict model:** two separate dimensions per repo. *Liveness* comes from rules (archived flag, last commit), giving a Health class. *Popularity* comes from stars and is shown as its own marker. Other signals give detail.
- **Non-GitHub links:** marked "not analyzed".
- **Link scope:** on github.com, the README; elsewhere, every link on the page (no main-content detection).
- **Default thresholds:** archived = dead. Last commit ≤ 3 months = healthy, 3–9 months = aging, > 9 months = dead. Stars < 100 = niche, 100–1,000 = known, > 1,000 = popular. Issues/PRs, release and contributors are detail only.
- **Visual design:** owned by UX (Sally). This PRD fixes only what the page must communicate.

**Shared nouns.** Awesome-list page, Entry, Repo link, Health signals, Health class, Analysis run, Settings, GitHub API.

## Invariants
- **INV-1 — Read-only access:** ALA shall send only read requests to the GitHub API.
- **INV-2 — Token stays local:** ALA shall send the PAT only to the GitHub API.
- **INV-3 — Original content preserved:** ALA shall not delete original entries from the awesome-list page.

## Journeys and flows
### UJ-1 — Shortlist the live projects on a GitHub awesome-list
Protagonist: Lena, a security researcher, opens `github.com/ottosulin/awesome-ai-security` (≈300 entries).
1. Lena clicks the injected **Analyze** button beside the README (or the ALA toolbar icon). (REQ-01, REQ-02, REQ-03)
2. ALA shows a progress indicator with counts, e.g. "143 / 300". (REQ-05, REQ-07, REQ-09, REQ-10)
3. ALA marks each entry in place: a Health class marker, a Popularity marker, and detail signals on hover. Non-GitHub links show "not analyzed". (REQ-08, REQ-11–REQ-18, REQ-21, REQ-22)
4. A summary bar at the top reads e.g. "266 analyzed: 61 healthy · 80 aging · 125 dead · 34 not analyzed". (REQ-19, REQ-31)
5. **Value moment:** Lena sets dead entries to *hidden* and scans the remaining ~140 entries, shortlisting 20 in under 2 minutes. (REQ-20, REQ-30)

### UJ-2 — Analyze an awesome-list outside github.com
Protagonist: Lena opens an awesome-list rendered on a non-GitHub site (e.g. a docs site or mirror).
1. No injected button appears. Lena clicks the ALA toolbar icon.
2. ALA scans the page's links for GitHub repo links and continues as in UJ-1, steps 2–5. (REQ-02, REQ-06, REQ-26)

### UJ-3 — First run without a token
1. Lena clicks Analyze without a saved PAT.
2. ALA does not start the Analysis run. ALA shows a message with a link to Settings. (REQ-04, REQ-24)
3. Lena saves a PAT in Settings, returns, and clicks Analyze. The flow continues as in UJ-1. (REQ-27)

### UJ-4 — Tune the verdict
1. Lena opens Settings.
2. Lena changes the Health class thresholds, the popularity bands, and the dead-entry display (normal / dimmed / hidden). (REQ-27)
3. The threshold and band changes apply to the next Analysis run (REQ-28). Display-mode changes apply immediately to the current page (REQ-20).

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
- **REQ-29 — Browsers:** ALA shall install and run the UJ-1 journey on current Firefox and current Chrome releases. (Chrome pending OQ-1)

**Measurement**
- **REQ-30 (OKR-1) — Run duration:** WHEN the user analyzes a page with 300 Repo links and a valid PAT, ALA shall complete the Analysis run within 60 seconds.
- **REQ-31 (OKR-1) — Show duration:** WHEN an Analysis run ends, ALA shall show the run duration in the summary bar.

## Rules, edge cases and failure modes
| Case | What ALA does |
|---|---|
| No PAT saved | Does not start; links to Settings |
| PAT invalid or revoked | Stops the run; shows an error with a link to Settings |
| Rate limit reached mid-run | Marks remaining entries "unknown"; keeps the completed results |
| Repo deleted, renamed or private | Follows the redirect for renamed repos; otherwise marks the entry "unknown" |
| Network error for one repo | Marks that entry "unknown"; continues |
| Same repo linked several times | Fetches once; marks every occurrence |
| Link to a GitHub user/org, file or issue, or a non-GitHub link | Marks "not analyzed"; links to a file or folder inside a repo count as that repo |
| User clicks Analyze again | Clears the old markers and runs a fresh Analysis run |
| Page has zero repo links | Shows "no GitHub repos found" |

## Instrumentation
No telemetry (internal tool).
- **OKR-1:** the user self-times shortlisting on three reference lists (including `ottosulin/awesome-ai-security`): from clicking Analyze to having 20 candidates. The run-duration part comes from the summary bar (REQ-31); the rest is read by the user. Target: Good ≤ 2 min.

## Seams
| Other side | What ALA needs | Owner | When unavailable |
|---|---|---|---|
| GitHub API | Repo metadata for Health signals; authenticated with the user's PAT | GitHub | Entries marked "unknown" (REQ-21, REQ-22, REQ-24) |
| github.com page structure | A stable README location for the injected button and link scope | GitHub | Toolbar icon still works; link scope falls back to the whole page |



## Chunky story slice map
| Story | Outcome | Journey beats |
|---|---|---|
| **S1 — Analyze and mark a list** | From the toolbar, with a saved PAT, the user sees health and popularity markers and live progress on any page; failures show "unknown"; runs in Firefox and Chrome | UJ-1.2–3, UJ-2, UJ-3 |
| **S2 — Triage the results** | Injected button, summary bar with duration, hover detail, dead-entry display mode | UJ-1.1, UJ-1.4–5 |
| **S3 — Tune the verdict** | Settings page for thresholds, bands and display mode | UJ-4 |

**100% REQ Coverage Matrix**
| Item | Story | Item | Story |
|---|---|---|---|
| REQ-01 | S2 | REQ-17 | S1 |
| REQ-02 | S1 | REQ-18 | S2 |
| REQ-03 | S1 | REQ-19 | S2 |
| REQ-04 | S1 | REQ-20 | S2 |
| REQ-05 | S1 | REQ-21 | S1 |
| REQ-06 | S1 | REQ-22 | S1 |
| REQ-07 | S1 | REQ-23 | S1 |
| REQ-08 | S1 | REQ-24 | S1 |
| REQ-09 | S1 | REQ-25 | S1 |
| REQ-10 | S1 | REQ-26 | S1 |
| REQ-11 | S1 | REQ-27 | S3 (PAT field in S1) |
| REQ-12 | S1 | REQ-28 | S3 |
| REQ-13 | S1 | REQ-29 | S1 |
| REQ-14 | S1 | REQ-30 (OKR-1) | S1 |
| REQ-15 | S1 | REQ-31 (OKR-1) | S2 |
| REQ-16 | S1 | INV-1, INV-2, INV-3 | S1 |

Uncovered: none.

## Open questions
- **OQ-1 — Chrome in scope?** The user wants Chrome support but doesn't know the cost. Owner: Winston (architect) to assess the cross-browser cost, then the user decides. Needed before S1. Blocks REQ-29.
- **OQ-2 — Sharing with colleagues without a store.** Firefox normally needs signed add-ons for permanent installs. Owner: Winston. Needed before the first colleague install. Blocks none.
- **OQ-3 — Meaning of "last commit".** Last push to the default branch, or the latest commit date? Owner: Winston. Needed for S1. Blocks REQ-12–REQ-14.
- **OQ-4 — Non-repo links outside GitHub.** With whole-page scanning, marking every nav link "not analyzed" would clutter the page, so REQ-08 limits marking to github.com. Owner: user. Needed for S1. Blocks REQ-08.
- **OQ-5 — Marker visuals.** How the Health class, popularity, summary bar and dimming look. Owner: Sally (UX). Needed before S2. Blocks REQ-16–REQ-20.
- **Later epic — Scan caching:** reuse previous scan results (the user's words: "caching already previous scans").
