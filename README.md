# awesome-list-analyzer

A Firefox and Chrome extension that analyzes awesome lists to find the most useful projects.

On an awesome-list page you click **Analyze**. The extension then marks every GitHub repo link in place with its health and popularity. You can skip stale projects and shortlist the ones worth a look, for example 20 out of 300 entries in about 2 minutes.

## Features

- **Health marker** next to each repo link:
  - **Healthy**: last commit within 89 days.
  - **Aging**: last commit 90–270 days ago.
  - **Dead**: archived, or last commit more than 270 days ago.
  - **Unknown**: the repo could not be fetched, for example because it was not found or the rate limit was hit.
- **Popularity marker**: one to five stars by repo stars (defaults: ★ under 100, ★★ 100–999, ★★★ 1,000–9,999, ★★★★ 10,000–49,999, ★★★★★ 50,000+). Optionally shows the star count, for example "★★★ (3k)".
- **Toplist**: after a run completes, a Toplist button in the status bar opens a modal table of every analyzed repo (the entry's description from the page, condensed to 10 words with the full text as a tooltip, stars, last commit as days and date, health, open issues and PRs, latest release as days, date and version). Click a column header to sort; by default it sorts by stars, and ties break on stars and then repo name. Repos that could not be fetched are listed last. The title shows the repo count (and how many are hidden), the health column uses the same colored markers as the page, and when every repo is hidden the table says so with a link to settings. Each repo has a Locate button that closes the table and scrolls to its entry on the page (disabled when your rules hide that entry). Full description text appears in a hover card, the page behind the table does not scroll, and Tab stays inside the table. By default the table ignores the entry hiding rules; a checkbox in the settings applies them to the Toplist too (hidden repos are left out, dimmed ones are faded). The table follows settings changes.
- **Hover card** with all signals: last commit, stars, open issues and PRs, latest release, and contributor count.
- **Summary bar** with counts per class and the run duration.
- **Entry hiding**: for health (from Aging or Dead), popularity (up to ★ to ★★★★), and links that were not analyzed, choose show, dim, or hide. The strongest rule wins, changes apply to open pages at once, and hidden entries stay in the page DOM.
- **Status bar**: an "Extension settings" link in the page's status bar opens this page.
- **Settings**: your GitHub token, health limits in days, popularity levels per row with live lower limits, a show-star-counts option, entry hiding, and how many hours GitHub results are cached (default 24, 0 = off) with a Clear cache button. Changes to these settings update already-analyzed pages immediately, with no new run.
- **Two ways to start a run**: the toolbar icon on any page, or the Analyze button injected beside the README on github.com repos whose name starts with "awesome". While a run is active the button shows a spinner and reads "Analyzing (may take > 15 seconds)".

On github.com the extension reads links from the README only. On other sites it reads all links on the page. Links on github.com that aren't repo links are marked "not analyzed". Re-running replaces the previous markers.

## Privacy and safety

- **Read-only:** the extension sends only read requests to the GitHub API.
- **Token stays local:** your personal access token is stored in `browser.storage.local` and sent only to `api.github.com`.
- **Original content preserved:** the extension never deletes original entries from the page.
- **No telemetry.**

See the full [privacy policy](PRIVACY.md). Firefox shows the token and the page's repo links as required data at install; Firefox 140 or later (Android 142) is required for that built-in consent.

## Setup

You need [Node.js](https://nodejs.org/) and [pnpm](https://pnpm.io/).

```sh
pnpm install
```

### Create a GitHub token

Create a [personal access token](https://github.com/settings/tokens). The extension only reads public repo data, so a token with no extra scopes is enough. The token panel on the settings page links straight to GitHub's token form. Open the extension's settings page and paste the token there. Without a token, Analyze shows a message linking to settings instead of starting.

## Development

| Command | What it does |
| --- | --- |
| `pnpm dev` | Run the extension in development mode with hot reload (Chrome). |
| `pnpm dev:firefox` | Same, for Firefox (Manifest V3). |
| `pnpm build` | Production build for Firefox and Chrome into `.output/`. |
| `pnpm zip` | Zip the Chrome build for the Chrome Web Store (`.output/*-chrome.zip`). |
| `pnpm zip:firefox` | Zip the Firefox build and its sources (`.output/*-firefox.zip` and `.output/*-sources.zip`). |
| `pnpm test` | Run the unit tests (Vitest, with happy-dom). |
| `pnpm typecheck` | Typecheck the project with `tsc --noEmit`. |
| `pnpm release:firefox` | Sign an unlisted Firefox build for self-distribution (see below). |
| `pnpm submit:firefox` | Submit the Firefox build for public listing on AMO (see below). |

### Load a build manually

After `pnpm build`:

- **Chrome:** open `chrome://extensions`, enable Developer mode, choose **Load unpacked**, and select `.output/chrome-mv3`.
- **Firefox:** open `about:debugging#/runtime/this-firefox`, choose **Load Temporary Add-on**, and select `.output/firefox-mv3/manifest.json`. Temporary add-ons are removed when Firefox restarts.

### Publishing

Bump `version` in `package.json` for every release; the stores reject a version they have already seen. Before submitting, run `pnpm test`, `pnpm typecheck` and `pnpm build`, and load both builds once.

**Chrome Web Store:** run `pnpm zip` and upload `.output/awesome-list-analyzer-<version>-chrome.zip` in the [developer dashboard](https://chrome.google.com/webstore/devconsole). The listing text, permission justifications and privacy answers are in [`store/submission.md`](store/submission.md); the privacy policy is [`PRIVACY.md`](PRIVACY.md).

**Firefox (AMO), listed:** create API keys at <https://addons.mozilla.org/developers/addon/api/key/>, then:

```sh
export WEB_EXT_API_KEY=...      # AMO JWT issuer
export WEB_EXT_API_SECRET=...   # AMO JWT secret
pnpm submit:firefox --first     # first submission: also creates the listing from store/amo-metadata.json
pnpm submit:firefox             # every later version
```

The script builds the extension, zips the sources, and uploads both for review (it does not wait for approval). You can also upload `.output/awesome-list-analyzer-<version>-firefox.zip` and `.output/awesome-list-analyzer-<version>-sources.zip` by hand in the [AMO developer hub](https://addons.mozilla.org/developers/).

**Firefox, self-distributed:** to install permanently without a listing, sign an unlisted build:

```sh
pnpm release:firefox
```

The signed `.xpi` is written to `.output/signed/`. The signing keys must always come from the environment.

### Build from source

AMO reviewers (and anyone else) can reproduce the Firefox build from the sources zip or a checkout. You need Node.js 22 or later and pnpm 11.18.0 (`corepack enable` picks the right pnpm from `package.json`):

```sh
pnpm install --frozen-lockfile
pnpm exec wxt build -b firefox   # output: .output/firefox-mv3
```

## Project layout

Built with [WXT](https://wxt.dev/), TypeScript (strict), and no UI framework.

| Path | Purpose |
| --- | --- |
| `entrypoints/background.ts` | Owns the token and every GitHub API call. Injects the content script on non-GitHub pages. |
| `entrypoints/github.content.ts` | Content script on github.com: the Analyze button. |
| `entrypoints/inject.content.ts` | Content script for runs started from the toolbar on other pages. |
| `entrypoints/options/` | Settings page (plain HTML and TypeScript). |
| `lib/` | Shared modules, each with its Vitest tests beside it: `extract` (links to repos), `classify` (signals and settings to verdict), `github` (API client), `cache` (timed storage of GitHub results), `settings`, `messages` (types), `page`, `toplist` (the Toplist modal and its sorting), `button`, `sender`, `validate`. |
| `tests/fixtures/` | HTML fixture pages used by the tests. |
| `scripts/release-firefox.sh` | Signed unlisted Firefox release. |
| `scripts/submit-firefox.sh` | Submission to AMO for public listing. |
| `store/` | Store submission text: `submission.md` (permission justifications, data disclosure, reviewer notes) and `amo-metadata.json` (AMO listing). |
| `PRIVACY.md` | Privacy policy. |

The content script handles all page DOM work. It talks to the background over a `runtime.Port` named `ala-run`. The background fetches repo data in batches using the GitHub GraphQL API.

## Project documentation

This project is built with the [BMad Method](https://docs.bmad-method.org/). The planning record for the first epic lives in [`_bmad-output/.archive/epic-ala/`](_bmad-output/.archive/epic-ala/):

- [Epic and requirements](_bmad-output/.archive/epic-ala/epic-ala.md)
- [Product requirements](_bmad-output/.archive/epic-ala/prd-epic-ala/prd-epic-ala.md)
- [Technical design](_bmad-output/.archive/epic-ala/arch-epic-ala/arch-epic-ala.md)
- [UX design](_bmad-output/.archive/epic-ala/ux-epic-ala/ux-epic-ala.md)
- [Retrospective](_bmad-output/.archive/epic-ala/epic-ala-retrospective.md)

## Non-goals

Caching previous scans, analysis of non-GitHub links, and telemetry are out of scope for now.

## License

[MIT](LICENSE)
