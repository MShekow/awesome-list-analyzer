# Privacy policy

Awesome-List Analyzer is a browser extension (Firefox and Chrome) that marks GitHub repository links on awesome-list pages with health and popularity. It has no server of its own and no telemetry. The developer receives no data from you.

Last updated: 2026-12-10

## What the extension sends, and to whom

The extension talks to one service only: the GitHub API at `api.github.com`. When you click **Analyze**, it sends:

- **Your GitHub personal access token**, which you paste into the settings page. It is sent only to `api.github.com`, as the `Authorization` header, to authenticate the requests.
- **The owner and name of each GitHub repository linked on the page you analyze** (for example `owner/repo`). These are the repositories whose health and popularity are looked up.

The extension does not send the address or content of the page you are on, your browsing history, or any other personal information. All requests are read-only queries for public repository data (last commit, stars, open issues and pull requests, latest release, contributor count).

GitHub handles these requests under its own [privacy statement](https://docs.github.com/site-policy/privacy-policies/github-general-privacy-statement).

## What the extension stores on your device

Everything is stored locally in the browser (`storage.local`) and never leaves your device except as described above:

- your GitHub token
- your settings (health limits, popularity levels, hiding rules, cache duration)
- a timed cache of GitHub results, so repeated runs do not query GitHub again (default 24 hours; you can turn it off or clear it in the settings)

## What the extension does not do

- It does not collect analytics, usage statistics, crash reports, or identifiers.
- It does not sell or share data with anyone, and it does not use data for advertising.
- It does not send anything to the developer or to any third party other than GitHub.
- It never deletes or alters the original entries of the page you analyze; it only adds markers and, if you choose, dims or hides entries.

## Permissions

- `storage`: keep the token, settings and cache.
- `activeTab` and `scripting`: when you click the toolbar icon, read the links on the current page.
- `https://api.github.com/*`: query repository data from GitHub.
- A content script on `https://github.com/*`: show the Analyze button beside the README on repository pages.

## Your control

- Remove the token or change settings on the extension's settings page at any time.
- Use **Clear cache** on the settings page to delete cached results.
- Uninstalling the extension deletes all stored data.
- Revoke the token at any time at <https://github.com/settings/tokens>.

## Changes

If the extension's data handling changes, this policy is updated in the same release and the date above changes.

## Contact

Questions or concerns: open an issue at <https://github.com/MShekow/awesome-list-analyzer/issues>.
