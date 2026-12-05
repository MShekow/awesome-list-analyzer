# Review log: story 1 walkthrough

Target: commit a93e8e0


## 1 — whole change — Test (live client run)

Session: ses_dbe3d76f2ffe5hqxva7l0IG72X · Timestamp: 2026-12-05T17:27:50+0100

- Action: ran extract, runAnalysis and classify headless (Node, happy-dom) against the live README of ottosulin/awesome-ai-security with the gh CLI token.
- Result: 342 links, 233 unique repos, 233 results in 19.9 s, no rate limit. 151 healthy, 43 aging, 37 dead, 2 unknown. Passed for the data path.
- Open: browser install, marker rendering, OQ-6 and the real toolbar flow not tested; the REQ-30 timing in a browser is still manual.

## 2 — whole change — Drive (Chrome via wxt dev)

Session: ses_dbe3d76f2ffe5hqxva7l0IG72X · Timestamp: 2026-12-05T17:35:55+0100

- Action: user drove Chrome on github.com/ottosulin/awesome-ai-security with a saved PAT.
- Result: found a bug, fixed: manifest had no `action`, so the toolbar click never fired (wxt.config.ts, uncommitted). After the fix the run works: README links get markers, "Done in 16.6 s" (REQ-30 met in Chrome). Progress updates only per batch (every few seconds), accepted as-is: batches of 50, 3 in flight.
- Open: Firefox, OQ-6, off-github.com list, re-run, no-token and bad-token paths not driven. The missing-action bug shows no test checks the manifest.

## 3 — whole change — Drive (Chrome, steps 4-6)

Session: ses_dbe3d76f2ffe5hqxva7l0IG72X · Timestamp: 2026-12-05T17:38:54+0100

- Action: user drove re-run, no-token message, and an off-github.com list in Chrome.
- Result: all three worked as expected (REQ-25, REQ-04, REQ-06 in Chrome). Off-github list size and timing not reported.
- Open: Firefox and OQ-6; timed 300-entry off-github list.

## 4 — whole change — Drive (Firefox via wxt dev)

Session: ses_dbe3d76f2ffe5hqxva7l0IG72X · Timestamp: 2026-12-05T17:42:29+0100

- Action: user drove the Firefox MV3 dev build on github.com/ottosulin/awesome-ai-security with a saved PAT.
- Result: markers appear, run took 14 s (REQ-29, REQ-30 met in Firefox). No permission prompt appeared and no console errors. OQ-6 resolved for the dev build: no "Grant access" button needed. Not verified for a permanent install of a signed build.
- Open: timed 300-entry list off github.com.
