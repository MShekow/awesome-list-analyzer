<p align="center">
  <img src="logo.svg" alt="awesome-list-analyzer logo" width="128" height="128">
</p>

<h1 align="center">awesome-list-analyzer</h1>

<p align="center">
  A Firefox and Chrome extension that analyzes awesome lists to find the most useful projects.
</p>

<p align="center">
  <a href="https://addons.mozilla.org/addon/awesome-list-analyzer/"><img src="assets/badges/get-the-addon-firefox.png" alt="Get the add-on for Firefox" width="172" height="60"></a>
  &nbsp;&nbsp;
  <a href="https://chromewebstore.google.com/detail/awesome-list-analyzer/kpacdhabcigienjiminlfmajhiefmned"><img src="assets/badges/available-in-the-chrome-web-store.png" alt="Available in the Chrome Web Store" width="206" height="58"></a>
</p>

## Why do I need this?

Awesome lists are a great way to discover projects, guides and other resources about a topic. But because authors only ever _add_ entries, these lists accumulate many aged (or dead) projects. This extension identifies outdated or unpopular projects, saving you the time of checking each one by hand.

## How does it work?

On an awesome-list page you click the extension's **Analyze** button. The extension then scans every GitHub.com repository link it finds on the page and adds a health and popularity badge to each one. In the extension's settings you can configure dimming or hiding of dead or unpopular entries. You can also open a "Toplist" popup with sortable columns to get an overview of the most popular and healthy projects.

The extension needs a GitHub personal access token to fetch repository data; see [Setup](#setup).

## Features

- **Starting a run**: either click the extension's icon in the toolbar (works on any page), or the Analyze button injected into the README of github.com repos whose repo name starts with "awesome".
- **Health marker** badges with 3 categories (healthy, aging, dead) next to each repo link (may also be "unknown" if the repo could not be fetched).
- **Popularity marker**: badges with 5 levels, optionally shows the star count, for example "★★★ (3k)".
- **Status bar** with counts per class and the run duration.
- **Hover card / tooltip** with all signals: last commit, stars, open issues and PRs, latest release, and contributor count.
- **Toplist**: a Toplist button in the status bar opens a popup table of every analyzed repo. The table contains the entry's description, stars, last commit date, health, open issues and PRs, and latest release date. Columns are sortable; by default it sorts by stars. Each repo has a _Locate_ button that closes the table and scrolls to its entry on the page.
- **Settings dialog** which lets you configure a (mandatory) GitHub token, the health limits, popularity levels, entry hiding, and caching of previous runs. Changes to these settings update already-analyzed pages immediately, with no new run.

On github.com the extension reads links from the README only. On other sites it reads all links on the page. Links on github.com that aren't repo links are marked "not analyzed".

## Privacy and safety

- **Read-only:** the extension sends only read requests to the GitHub API.
- **Token stays local:** your GitHub personal access token is stored in `browser.storage.local` and sent only to `api.github.com`.
- **Original content preserved:** the extension never deletes original entries from the page.
- **No telemetry.**

See also the full [privacy policy](PRIVACY.md).

## Install

- **Firefox:** [Add-ons for Firefox (AMO)](https://addons.mozilla.org/addon/awesome-list-analyzer/)
- **Chrome** (and other Chromium-based browsers): [Chrome Web Store](https://chromewebstore.google.com/detail/awesome-list-analyzer/kpacdhabcigienjiminlfmajhiefmned)

## Setup

Create a [personal access token](https://github.com/settings/tokens). The extension only reads public repo data, so a token with no extra scopes is enough. The token panel on the settings page links straight to GitHub's token form. Open the extension's settings page and paste the token there. Without a token, Analyze shows a message linking to settings instead of starting.

## Development

You need [Node.js](https://nodejs.org/) and [pnpm](https://pnpm.io/).

```sh
pnpm install
```

| Command | What it does |
| --- | --- |
| `pnpm dev` | Run the extension in development mode with hot reload (Chrome). |
| `pnpm dev:firefox` | Same, for Firefox (Manifest V3). |
| `pnpm build` | Production build for Firefox and Chrome into `.output/`. |
| `pnpm zip` | Zip the Chrome build for the Chrome Web Store (`.output/*-chrome.zip`). |
| `pnpm zip:firefox` | Zip the Firefox build and its sources (`.output/*-firefox.zip` and `.output/*-sources.zip`). |
| `pnpm test` | Run the unit tests (Vitest, with happy-dom). |
| `pnpm typecheck` | Typecheck the project with `tsc --noEmit`. |
| `GITHUB_TOKEN=… pnpm test:e2e` | Build, then run the end-to-end tests (Playwright, Chromium, see below). |
| `pnpm release:firefox` | Sign an unlisted Firefox build for self-distribution (see below). |
| `pnpm submit:firefox` | Submit the Firefox build for public listing on AMO (see below). |

### End-to-end tests

`pnpm test:e2e` builds the extension and runs a small Playwright suite in `tests/e2e` against the real github.com and api.github.com (nothing is mocked). It needs `GITHUB_TOKEN` in the environment, for example `GITHUB_TOKEN=$(gh auth token) pnpm test:e2e`, and fails without it. The token is saved only in the extension's own settings and used only for read requests to `api.github.com`. Install the browser once with `pnpm exec playwright install chromium`. Because the tests use live pages, a change on GitHub's side can make them fail.

### CI and dependency updates

The GitHub Actions workflow `.github/workflows/ci.yml` runs on pull requests, pushes to `main` and `renovate/**`, and manually. It typechecks, runs the unit tests, builds, lints the Firefox build with `web-ext`, builds both zips, and runs the end-to-end tests with the built-in `GITHUB_TOKEN`. [Renovate](https://docs.renovatebot.com/) (`renovate.jsonc`, needs the Renovate GitHub App installed) opens update branches and merges minor and patch updates once CI is green. Major updates of dependencies need manual review. Updates of GitHub Actions, majors included, are merged automatically once CI is green, but only after the release is 3 days old.

### Load a build manually

After `pnpm build`:

- **Chrome:** open `chrome://extensions`, enable Developer mode, choose **Load unpacked**, and select `.output/chrome-mv3`.
- **Firefox:** open `about:debugging#/runtime/this-firefox`, choose **Load Temporary Add-on**, and select `.output/firefox-mv3/manifest.json`. Temporary add-ons are removed when Firefox restarts.

### Publishing

Bump `version` in `package.json` for every release; the stores reject a version they have already seen. Before submitting, run `pnpm test`, `pnpm typecheck` and `pnpm build`, and load both builds once.

The extension is live on both stores (see [Install](#install)); the steps below publish new versions.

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
| `lib/` | Shared modules, each with its Vitest tests beside it: `extract` (links to repos), `classify` (signals and settings to verdict), `github` (API client), `cache` (timed storage of GitHub results), `settings`, `messages` (types), `page`, `toplist` (the Toplist popup and its sorting), `hiding` (show, dim or hide rules per entry), `format` (star counts and level ranges as text), `button`, `sender`, `validate`. |
| `tests/fixtures/` | HTML fixture pages used by the tests. |
| `tests/e2e/`, `playwright.config.ts` | Live end-to-end tests (Playwright, Chromium). |
| `.github/workflows/ci.yml`, `renovate.jsonc` | CI workflow and Renovate configuration. |
| `scripts/release-firefox.sh` | Signed unlisted Firefox release. |
| `scripts/submit-firefox.sh` | Submission to AMO for public listing. |
| `store/` | Store submission text: `submission.md` (permission justifications, data disclosure, reviewer notes) and `amo-metadata.json` (AMO listing). |
| `PRIVACY.md` | Privacy policy. |
| `logo.svg` | Extension logo; the build generates the extension icons from it. |
| `assets/badges/` | Store badges shown at the top of this README. |

The content script handles all page DOM work. It talks to the background over a `runtime.Port` named `ala-run`. The background fetches repo data in batches using the GitHub GraphQL API.

## License

[MIT](LICENSE)
