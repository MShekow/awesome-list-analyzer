# Walkthrough: story 3, Tune the verdict

Target: commit `225f495` ("feat: tune the verdict")

Current block: none (all accepted)

- [x] **1. Intent** — accepted
- [x] **2. Broad strokes** — accepted
- [x] **3. Validation rules** — accepted
- [x] **4. Options page: tuning and access** — accepted
- [x] **5. Proof that runs use a snapshot** — accepted
- [x] **6. Signed Firefox release** — accepted (signing still pending on AMO)
- [x] **7. Periphery** — accepted

## 1. Intent

The user edits health thresholds and popularity bands on the options page, and colleagues install a signed Firefox build. A person signs the Firefox build with their Mozilla add-ons (AMO) account keys.

Source: the ticket [story-tune-the-verdict.md](../tickets/story-tune-the-verdict.md). It covers REQ-27 (edit settings, refuse bad values), REQ-28 (new values apply from the next run) and INV-2 (token and settings stay local). The Firefox host-permission button was added at planning (OQ-6).

## 2. Broad strokes

Open these in order:

- [lib/validate.ts](../../../lib/validate.ts) — pure rules for the four numbers.
- [entrypoints/options/main.ts](../../../entrypoints/options/main.ts) — the save button and the "Grant access" button.
- [lib/page.test.ts](../../../lib/page.test.ts) — the test that a run keeps its settings snapshot.
- [scripts/release-firefox.sh](../../../scripts/release-firefox.sh) — build and sign.

Nothing about classification or the run flow changed; they already read a per-run snapshot.

## 3. Validation rules

One function, `validateTuning`, takes the raw field values and returns either cleaned numbers or the offending field's label and a message. Every value must be a positive whole number. Then aging must exceed healthy, and popular must exceed known.

- [lib/validate.ts](../../../lib/validate.ts)
- [lib/validate.test.ts](../../../lib/validate.test.ts)

## 4. Options page: tuning and access

Four number inputs are filled from stored settings. Save runs the validator. On failure it shows the message, marks the field, and writes nothing. On success it writes through the existing settings module. The access section shows whether `api.github.com` access is on, and the button asks the browser for it from inside the click.

- [entrypoints/options/index.html](../../../entrypoints/options/index.html)
- [entrypoints/options/main.ts](../../../entrypoints/options/main.ts)
- [lib/settings.test.ts](../../../lib/settings.test.ts) — saved values go only to `storage.local`.

## 5. Proof that runs use a snapshot

The test starts a run with 3/9-month settings, saves 1/2 mid-run, and checks the active run still shows "Healthy". A second run with the new values shows an aging pill.

- [lib/page.test.ts](../../../lib/page.test.ts)

## 6. Signed Firefox release

The script refuses to run without `WEB_EXT_API_KEY` and `WEB_EXT_API_SECRET`. It builds the Firefox MV3 build, then signs it as unlisted into `.output/signed/`.

- [scripts/release-firefox.sh](../../../scripts/release-firefox.sh)

## 7. Periphery

- [package.json](../../../package.json) — `release:firefox` script.
- [story-tune-the-verdict-plan.md](../tickets/story-tune-the-verdict-plan.md) — plan, triage log.
