# Store submission text

Copy-paste text for the Chrome Web Store and addons.mozilla.org (AMO) forms. Update it together with `wxt.config.ts` and `PRIVACY.md`.

## Single purpose (Chrome "Single purpose" field)

Show the health (last commit, archived) and popularity (stars) of every GitHub repository linked on an awesome-list page, so the user can skip stale projects and shortlist the good ones.

## Permission justifications

| Permission | Justification |
| --- | --- |
| `storage` | Stores the user's GitHub token, their settings (health limits, popularity levels, hiding rules) and a timed cache of GitHub results in `storage.local`. Nothing is synced or sent anywhere. |
| `activeTab` | When the user clicks the toolbar icon, grants temporary access to the current tab so the extension can read its repository links. No access exists until that click. |
| `scripting` | Injects the page-analysis script into the active tab after the user clicks the toolbar icon, on awesome-list pages that are not on github.com. |
| Host permission `https://api.github.com/*` | The only network destination. The background script queries the GitHub API for public repository data (last commit, stars, open issues and pull requests, latest release, contributor count). The user's GitHub token is sent only there. |
| Content script on `https://github.com/*` | Adds an Analyze button beside the README on repository pages, since many awesome lists are GitHub READMEs. On github.com it reads only the README links. |

No remote code is loaded or executed. All code is in the package, and the source is at <https://github.com/MShekow/awesome-list-analyzer> (MIT).

## Data disclosure

| Data | Where it goes | Why |
| --- | --- | --- |
| GitHub personal access token (entered by the user) | Stored locally; sent only to `api.github.com` | Authenticate the GitHub API requests (anonymous access has too low a rate limit) |
| Owner/name of the repositories linked on the analyzed page | Sent only to `api.github.com` | Look up their health and popularity |

Not collected: analytics, telemetry, page address or content, browsing history, identifiers. Privacy policy: `PRIVACY.md`.

## Notes for reviewers

- The extension needs a GitHub personal access token to do anything. A token with no scopes is enough. Create one at <https://github.com/settings/tokens/new?description=Awesome-List%20Analyzer>, then paste it into the extension's settings page (right-click the toolbar icon, then Options).
- To test: open <https://github.com/sindresorhus/awesome>, then click the toolbar icon or the **Analyze** button beside the README. Markers appear next to each repository link, and a status bar with a Toplist button appears when the run is done.
- Build from source (Firefox): Node.js 22 or later, pnpm 11.18.0. Run `pnpm install --frozen-lockfile`, then `pnpm exec wxt build -b firefox`. The output is in `.output/firefox-mv3`, and `pnpm zip:firefox` also writes the sources zip.
