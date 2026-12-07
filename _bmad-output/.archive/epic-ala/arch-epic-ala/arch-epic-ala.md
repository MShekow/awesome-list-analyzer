---
title: "Awesome-List Analyzer (ALA) — Epic Technical Design"
template: arch-epic
label: "Epic Technical Design"
version: 1.1.0
category: delivery
status: final
created: "2026-12-04"
updated: "2026-12-04"
sources: [_bmad-output/epic-ala/epic-ala.md, _bmad-output/epic-ala/prd-epic-ala/prd-epic-ala.md, README.md, "https://wxt.dev/guide/essentials/target-different-browsers", "https://docs.github.com/en/graphql/overview/rate-limits-and-query-limits-for-the-graphql-api"]
---

# Awesome-List Analyzer (ALA) — Epic Technical Design

## Table of Contents
- [Context and inherited spine](#context-and-inherited-spine) — epic, PRD, paradigm, boundaries
- [Codebase grounding](#codebase-grounding) — greenfield repo
- [Story seam contracts](#story-seam-contracts) — messages, RepoRef, HealthSignals, Settings
- [Data schema and migrations](#data-schema-and-migrations) — `storage.local` keys
- [Component and state flows](#component-and-state-flows) — run sequence, run states, failure paths
- [Invariants and decisions](#invariants-and-decisions) — AD-1 to AD-9
- [Stack](#stack) — pinned versions
- [Spine impact and deferred](#spine-impact-and-deferred) — items left to the build
- [Open questions](#open-questions)

## Context and inherited spine
- **Epic:** [epic-ala](../epic-ala.md). **Requirements:** [Epic PRD](../prd-epic-ala/prd-epic-ala.md), REQ-01 to REQ-31.
- **Invariants:** read-only access (INV-1), token stays local (INV-2), original content preserved (INV-3).
- **Target:** time to shortlist (OKR-1), Good ≤ 2 min. Technical bound: run duration (REQ-30) ≤ 60 s for 300 Repo links.
- **Parent spine:** none. This document sets the paradigm and stack inline.
- **Paradigm:** a client-only WebExtension. No server. The only external system is the GitHub API.
- **Operational boundary:** each user's browser and PAT. Internal distribution only (no store listing).
- **Telemetry:** none (PRD Instrumentation). The summary bar shows the run duration (REQ-31).
- **PRD open questions resolved here:** Chrome cost (OQ-1) → AD-7. Colleague install (OQ-2) → AD-9. Meaning of "last commit" (OQ-3) → AD-5.

## Codebase grounding
Greenfield. The repo holds only `README.md` and BMad tooling. There are no modules, data models, or test patterns to follow. This epic establishes them:

| Area | Convention set by this epic |
|---|---|
| Layout | WXT entrypoints: `entrypoints/background.ts`, `entrypoints/github.content.ts`, `entrypoints/options/` (plain HTML + TS) |
| Shared code | `lib/` for pure modules: `extract.ts` (links → RepoRef), `classify.ts` (signals + settings → verdict), `github.ts` (API client), `messages.ts` (types) |
| Tests | Vitest unit tests beside each `lib/` module; fixture HTML pages under `tests/fixtures/` run with happy-dom |
| Style | TypeScript strict mode; no UI framework (AD-7) |

## Story seam contracts
All three stories share these TypeScript types in `lib/messages.ts`. No `contract.yaml`: no sibling epic or external client consumes them.

**RepoRef.** `{ owner: string; name: string }`, both lowercase. The key is `"owner/name"`.
- The extractor accepts `https://github.com/<owner>/<name>` with an optional path suffix. A file or folder link counts as its repo (PRD rules table).
- The extractor rejects reserved first segments, so user, org, and site pages give no RepoRef: `orgs`, `topics`, `sponsors`, `settings`, `marketplace`, `features`, `collections`, `about`, and similar. The full deny-list lives in `extract.ts` (deferred to the build).
- The extractor treats a link with only one path segment (a user or org page) as "not analyzed".

**HealthSignals** (one per unique repo, REQ-10):
```ts
type HealthSignals = {
  resolved: string;            // "owner/name" after a rename (REQ-23)
  archived: boolean;
  lastCommit: string | null;   // ISO date of the default-branch head commit (AD-5)
  stars: number;
  openIssues: number;
  openPRs: number;
  latestRelease: { tag: string; publishedAt: string } | null;
  contributors?: number;       // filled in on hover only (AD-6)
};
type RepoResult = { key: string } & ({ status: "ok"; signals: HealthSignals } | { status: "unknown"; reason: "not-found" | "network" | "rate-limit" });
```

**Verdict** (`classify.ts`, pure): `{ health: "healthy" | "aging" | "dead" | "unknown"; popularity: "niche" | "known" | "popular" | null }`.

**Messages over the content script ↔ background `runtime.Port` named `ala-run`:**

| Direction | Message | Purpose |
|---|---|---|
| content → bg | `{ type: "start", repos: string[] }` | Unique repo keys for this run |
| bg → content | `{ type: "progress", done: number, total: number }` | REQ-09 |
| bg → content | `{ type: "results", items: RepoResult[] }` | One message per completed batch |
| bg → content | `{ type: "end", durationMs: number, rateLimited: boolean }` | REQ-19, REQ-31 |
| bg → content | `{ type: "error", kind: "no-token" \| "bad-token" }` | REQ-04, REQ-24 |

**One-shot `runtime.sendMessage`:**

| Message | Reply | Purpose |
|---|---|---|
| `{ type: "contributors", key }` | `{ count: number \| null }` | Hover detail (REQ-18, AD-6) |
| `{ type: "open-settings" }` | none | Link from error messages to the options page |

## Data schema and migrations
No database. `browser.storage.local` holds one key (AD-2). Nothing goes in `storage.sync`.

```ts
type Settings = {
  version: 1;
  pat: string | null;
  health: { healthyMaxMonths: number; agingMaxMonths: number };   // defaults 3, 9
  popularity: { knownMinStars: number; popularMinStars: number };  // defaults 100, 1001
  deadDisplay: "normal" | "dimmed" | "hidden";                     // default "normal"
};
```
- **Key:** `ala:settings`. A missing key means the defaults with `pat: null`.
- **Migrations:** `version` gives future epics, such as scan caching, a migration hook. This epic has no migrations.
- **Band edges** (from REQ-12 to REQ-15): healthy ≤ 3 months; aging > 3 and ≤ 9 months; dead > 9 months. Niche < 100 stars; known 100–1,000; popular ≥ 1,001. Months are calendar months back from the run start time.

## Component and state flows
**Components.**
- **Content script:** on github.com it is declared statically. On other sites the background injects it with `scripting.executeScript` when the toolbar icon is clicked (`activeTab`). It owns all page DOM work: extraction, markers, summary bar, display mode.
- **Background:** owns the PAT and every GitHub API call (AD-3).
- **Options page:** reads and writes `ala:settings`.

```mermaid
sequenceDiagram
  actor U as User
  participant C as Content script
  participant B as Background
  participant G as GitHub API
  U->>C: Click Analyze (or toolbar → B injects C)
  C->>C: Remove old [data-ala] nodes (REQ-25); extract RepoRefs; dedupe (REQ-07)
  alt zero repos
    C-->>U: "No GitHub repos found" (REQ-26)
  else
    C->>B: start(repos)
    alt no PAT
      B-->>C: error no-token → message + Settings link (REQ-04)
    else
      B->>B: Snapshot settings (REQ-28)
      loop batches of 50, max 3 in flight
        B->>G: POST /graphql (query only)
        G-->>B: data + per-alias errors
        B->>G: GET /repos/{o}/{n} for NOT_FOUND aliases (rename check, REQ-23)
        B-->>C: results + progress
        C->>C: Classify and mark entries (REQ-16, REQ-17)
      end
      B-->>C: end(durationMs, rateLimited)
      C-->>U: Summary bar (REQ-19, REQ-31)
    end
  end
```

**Run states (background):**
```mermaid
stateDiagram-v2
  [*] --> Idle
  Idle --> Running: start (PAT present)
  Idle --> Idle: start (no PAT) / error no-token
  Running --> Running: batch ok / results
  Running --> Aborted: HTTP 401 / error bad-token
  Running --> Draining: rate limit hit
  Draining --> Done: unfetched repos → unknown(rate-limit)
  Running --> Done: all batches settled
  Done --> Idle
  Aborted --> Idle
```

**Failure handling:**

| Condition | Detection | Result |
|---|---|---|
| Bad or revoked PAT | HTTP 401 | Abort; `error bad-token`; keep markers already shown (REQ-24) |
| Rate limit | HTTP 403/429 with `x-ratelimit-remaining: 0`, or GraphQL error type `RATE_LIMITED` | Stop new batches; remaining repos `unknown` (REQ-22) |
| Repo missing or private | Alias error `NOT_FOUND` and REST `GET /repos` gives 404 | `unknown(not-found)` (REQ-21) |
| Repo renamed | REST `GET /repos` follows the 301 to the new repo | Re-query the resolved name; `resolved` set (REQ-23) |
| Network or 5xx | fetch throws or status ≥ 500 | Retry the batch once after 2 s, then `unknown(network)` |
| Empty repo | `defaultBranchRef` is null | Health `unknown`; popularity still shown |
| Tab closed mid-run | Port disconnect | Background cancels outstanding fetches with `AbortController` |

**Budget check (REQ-30).** 300 repos → 6 GraphQL requests. Each costs about 1 primary-limit point, far under the 5,000 points per hour. At 3 in flight, that is 2 rounds of requests. Even at 5 s per request, the run takes about 10 s plus any rename lookups, inside 60 s. The run also stays under GitHub's secondary limits: 100 concurrent requests and 2,000 GraphQL points per minute.

**Display (S2).**
- **Entry:** the closest `li` ancestor of the link, else the link's parent block.
- **Dead-entry display:** "dimmed" and "hidden" add a class on the Entry. ALA never removes the Entry (INV-3). Display-mode changes apply live through `storage.onChanged` (REQ-20).
- **Markers:** spans with `data-ala` inserted after each link. A shadow root isolates marker styles from page CSS. Marker visuals belong to UX (OQ-5).

## Invariants and decisions
### AD-1 — GraphQL batch queries, never mutations
- **Binds:** REQ-07, REQ-10, REQ-30, INV-1
- **Prevents:** a 1,500+-request REST fan-out that cannot meet 60 s and uses a third of the hourly limit
- **Rule:** The GitHub client sends GraphQL documents with the `query` operation only. The client sends REST requests with `GET` only. A unit test rejects any document that contains `mutation`.
- **Why:** The user confirmed that a POST that carries only a query satisfies INV-1.

### AD-2 — PAT in local storage only
- **Binds:** INV-2, REQ-04, REQ-27
- **Prevents:** sync storage copying the token to Mozilla or Google servers, and the token leaking into page scripts
- **Rule:** The options page writes the PAT to `storage.local`. Only the background reads the PAT. The background sends the PAT only to `https://api.github.com`.

### AD-3 — Background owns network, content script owns DOM
- **Binds:** REQ-02, REQ-09, REQ-21 to REQ-24
- **Prevents:** two stories building competing fetch paths, and token access from page context
- **Rule:** Only `entrypoints/background.ts` and `lib/github.ts` call `fetch`. Only the content script changes the page DOM.

### AD-4 — Additive, tagged DOM changes
- **Binds:** INV-3, REQ-16 to REQ-20, REQ-25
- **Prevents:** marker stacking on re-run and loss of original entries
- **Rule:** The content script adds only nodes with a `data-ala` attribute, and toggles only classes prefixed `ala-`. On re-run, the content script removes these nodes and classes before it extracts links.

### AD-5 — "Last commit" is the default-branch head commit date
- **Binds:** REQ-12 to REQ-14 (resolves OQ-3)
- **Prevents:** pushes to other branches, such as bot branches, making stale repos look alive
- **Rule:** The client reads `defaultBranchRef.target.committedDate` as `lastCommit`. The client does not use `pushedAt`.

### AD-6 — Contributor count loads on hover
- **Binds:** REQ-10, REQ-18
- **Prevents:** 300 extra REST requests per run, because GraphQL has no contributor count
- **Rule:** WHEN the user hovers over a marker, the content script requests the count. The background calls `GET /repos/{o}/{n}/contributors?per_page=1&anon=1` and reads the last page number from the `Link` header. The background caches the count for the page session.

### AD-7 — One WXT codebase, MV3 for both browsers, no UI framework
- **Binds:** REQ-29 (resolves OQ-1)
- **Prevents:** a forked Firefox/Chrome codebase and framework weight on a single options page
- **Rule:** The build runs `wxt build -b firefox --mv3` and `wxt build -b chrome`. Code uses the `browser` namespace from WXT. The options page and markers use plain DOM APIs.
- **Why:** WXT defaults Firefox to MV2. Pinning MV3 keeps one manifest model.

### AD-8 — Pure classifier with a settings snapshot per run
- **Binds:** REQ-11 to REQ-15, REQ-28
- **Prevents:** half a page classified with old thresholds after a mid-run settings edit
- **Rule:** The content script reads settings once at run start. `classify(signals, settings, now)` has no side effects. Archived overrides age (REQ-11).

### AD-9 — Distribution through unlisted signing
- **Binds:** colleague install (resolves OQ-2)
- **Prevents:** temporary-only Firefox installs that disappear on restart
- **Rule:** The release script signs the Firefox build with `web-ext sign --channel=unlisted` and AMO API keys. Chrome users load the unpacked build in developer mode.

## Stack
| Name | Version |
|---|---|
| TypeScript | 7.0.2 |
| WXT | 0.21.5 |
| Vitest | 5.1.2 |
| happy-dom | 21.0.4 |
| web-ext | 10.9.0 |

Versions are current npm releases as of 2026-12-04. Browser targets: current Firefox and Chrome releases (REQ-29).

## Spine impact and deferred
**Spine impact:** None. There is no parent `arch-spine`.

**Deferred to `bmad-build`:**
- File-level task lists for S1–S3.
- The full reserved-path deny-list for the extractor.
- The exact GraphQL document text and alias naming.
- README container selector on github.com (fallback: whole page, per PRD Seams).
- Marker, summary bar, and dimming visuals (UX, OQ-5).

## Open questions
Neither question blocks story slicing. Both are revisited in S1.

- **OQ-6 — Firefox MV3 host permission prompt:** In Firefox MV3, the user may need to grant `api.github.com` access after install. Should the options page show a "Grant access" button that calls `permissions.request`? Owner: Winston, to verify during S1. Revisit: first Firefox install of the S1 build.
- **OQ-7 — Renames in GraphQL:** Does `repository(owner, name)` resolve renamed repos directly? If yes, the builder removes the REST rename check from the run flow. Owner: S1 builder, with a test query on one known renamed repo. Revisit: before S1 implements REQ-23.
