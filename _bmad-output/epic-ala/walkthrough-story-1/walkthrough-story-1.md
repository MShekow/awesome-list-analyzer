# Walkthrough: story 1, Analyze and mark a list

Target: commit `a93e8e0`. Current block: 1.

- [ ] **1. Intent** (unvisited)
- [ ] **2. Broad strokes** (unvisited)
- [ ] **3. Pure core: extract and classify** (unvisited)
- [ ] **4. GitHub client** (unvisited)
- [ ] **5. Run flow: background and page** (unvisited)
- [ ] **6. Options page and settings** (unvisited)
- [ ] **7. Periphery** (unvisited)

## 1. Intent

From the story: the user clicks the ALA toolbar icon on any awesome-list page and sees live progress, then a health and a popularity marker beside each repo link. Failures show "unknown". This story sets up the WXT project, the options page with a PAT field, and the Firefox and Chrome builds.

Source: [story file](tickets/story-analyze-and-mark-a-list.md).

## 2. Broad strokes

A client-only WebExtension. The page-side code finds repo links, the background fetches GitHub data in batches, and a pure function turns that data into markers.

- [background.ts](../../entrypoints/background.ts): toolbar click, token check, run orchestration
- [page.ts](../../lib/page.ts): all page work, markers and progress
- [github.ts](../../lib/github.ts): batched GraphQL client
- [extract.ts](../../lib/extract.ts) and [classify.ts](../../lib/classify.ts): link to repo, signals to verdict
- [options/main.ts](../../entrypoints/options/main.ts): PAT save and clear

## 3. Pure core: extract and classify

`parseRepoUrl` turns a link into a lowercase owner/name. It accepts repo, blob and tree links and rejects reserved paths, users and external hosts. `extractLinks` limits the scope to the README on github.com and takes the whole page elsewhere. `classify` applies the 3 and 9 month and 100 and 1,001 star edges, and archived always wins.

- [extract.ts](../../lib/extract.ts)
- [classify.ts](../../lib/classify.ts)
- [extract.test.ts](../../lib/extract.test.ts), [classify.test.ts](../../lib/classify.test.ts)

## 4. GitHub client

One GraphQL query per batch of 50 repos, with up to 3 batches in flight. Each repo is an alias. A 401 aborts the run, and a rate limit stops new batches and marks the rest "unknown". A 5xx is retried once. It sends only `query`, only to `api.github.com`. GraphQL follows renamed repos, so there is no REST rename check.

- [github.ts](../../lib/github.ts): `buildQuery`, `attempt`, `runAnalysis`
- [github.test.ts](../../lib/github.test.ts)

## 5. Run flow: background and page

The background handles the icon click and injects `inject.js` when it is not on github.com. When the page opens a port, the background checks for a PAT, sends the settings without the PAT, then streams progress and results. The page removes old `data-ala` nodes, extracts links, marks non-repo links "not analyzed" and adds a marker after each repo link.

- [background.ts](../../entrypoints/background.ts)
- [page.ts](../../lib/page.ts): `runOnPage`, `clearMarks`
- [page.test.ts](../../lib/page.test.ts)

## 6. Options page and settings

A plain page that saves or clears the PAT in `storage.local` under `ala:settings`.

- [options/main.ts](../../entrypoints/options/main.ts), [index.html](../../entrypoints/options/index.html)
- [settings.ts](../../lib/settings.ts)

## 7. Periphery

- [wxt.config.ts](../../wxt.config.ts): permissions and Firefox ID
- [messages.ts](../../lib/messages.ts): shared types
- [package.json](../../package.json), [vitest.config.ts](../../vitest.config.ts), [tsconfig.json](../../tsconfig.json): scaffold
- [github.content.ts](../../entrypoints/github.content.ts), [inject.content.ts](../../entrypoints/inject.content.ts): content script entries
