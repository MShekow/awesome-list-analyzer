---
id: 3
type: story
title: "Tune the verdict"
parent: epic-ala
covers: [REQ-27, REQ-28]
okrs: []
invariants: [INV-2]
context: [_bmad-output/epic-ala/arch-epic-ala/arch-epic-ala.md, _bmad-output/epic-ala/prd-epic-ala/prd-epic-ala.md]
after: [1]
refined: true
hitl: true
risk: low
---

# Tune the verdict

## Description

The user edits health thresholds and popularity bands on the options page, and colleagues install a signed Firefox build. A person signs the Firefox build with their Mozilla add-ons (AMO) account keys.

## Requirements

- **REQ-27 — Edit thresholds:** ALA shall let the user edit the healthy and aging month thresholds on the options page.
- **REQ-27 — Edit bands:** ALA shall let the user edit the known and popular star bands on the options page.
- **REQ-27 — Reject bad values:** IF the user enters a non-positive or out-of-order threshold or band, THEN ALA shall refuse to save it and name the field.
- **REQ-28 — When settings apply:** WHEN the user changes thresholds or bands, ALA shall use the new values from the next Analysis run.
- **REQ-28 — No mid-run change:** WHILE an Analysis run is active, ALA shall classify with the settings read at run start.
- **AD-9 — Signed release:** The release script shall produce a Firefox build signed through unlisted AMO signing.

## Invariants & Boundaries

- Binding invariants: `INV-2` (token stays local)
- Binding decisions: AD-2 (PAT in local storage), AD-8 (settings snapshot per run), AD-9 (unlisted signing).
- Must not change: the PAT field (S1) and dead-entry display setting (S2).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| REQ-27 | Healthy = 1 month, popular = 5,000 stars | Saved; reload shows the values | Unit test |
| REQ-27 | Aging lower than healthy | Not saved; field named | Unit test |
| REQ-28 | Change threshold mid-run | Current run unchanged; next run uses new value | Unit test |
| INV-2 | Settings after save | Stored in `storage.local`, nothing in `storage.sync` | Unit test |
| AD-9 | Run release script with AMO keys | Signed `.xpi` installs permanently in regular Firefox | Manual |

Verify: Set the healthy threshold to 1 month, re-run a list, and see entries move from healthy to aging; a colleague installs the signed `.xpi` and it survives a Firefox restart.

## References

- parent — _bmad-output/epic-ala/epic-ala.md, section Requirements
- prd — _bmad-output/epic-ala/prd-epic-ala/prd-epic-ala.md, section Journeys and flows (UJ-4)
- architecture — _bmad-output/epic-ala/arch-epic-ala/arch-epic-ala.md, section Data schema and migrations, AD-2, AD-8, AD-9

## Notes

- Decision (2026-12-04): Signed Firefox release lives here as a person-done step with the user's AMO account.
- Assumption: Invalid threshold or band values are refused on save; the PRD is silent.
- Firefox MV3 treats host_permissions as optional: a normal signed install may leave api.github.com access off (about:addons > Permissions), so runs fail as unknown. Verify on the signed build and document or prompt for it (OQ-6).
