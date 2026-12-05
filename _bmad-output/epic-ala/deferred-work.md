- source_plan: `_bmad-output/epic-ala/tickets/story-analyze-and-mark-a-list-plan.md`
  summary: REQ-23 renamed-repo handling has no automated test.
  evidence: GraphQL was checked live against a renamed repo, but nothing in the suite pins it. Unverified medium.
- source_plan: `_bmad-output/epic-ala/tickets/story-analyze-and-mark-a-list-plan.md`
  summary: Person-done checks remain: install on Firefox and Chrome, OQ-6 permission prompt, timed 60 s run, second 300-entry list off github.com.
  evidence: Cannot be settled by inspection or unit tests.

- source_plan: `_bmad-output/epic-ala/tickets/story-triage-the-results-plan.md`
  summary: Dead-entry dim/hide targets the closest `li`, so a dead parent in a nested list or an li with several repo links affects live entries too.
  evidence: Review finding; the plan specified closest `li`, so it is a design limit, not a deviation.
- source_plan: `_bmad-output/epic-ala/tickets/story-triage-the-results-plan.md`
  summary: The background `contributors` handler does not check the message sender.
  evidence: Review finding; any extension context could trigger a PAT-authenticated GET (read-only, api.github.com only).
