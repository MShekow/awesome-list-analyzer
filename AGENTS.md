<!-- bmad:context -->
<!-- Verified 2026-12-07 against 8433326. Managed by bmad-project-context; edits inside this block are replaced on refresh. Keep anything you want preserved outside the markers. -->

## awesome-list-analyzer

Firefox/Chrome WebExtension that marks GitHub repo links on awesome-list pages with health and popularity. WXT, TypeScript strict, no UI framework, pnpm. Planning lives in `_bmad-output/`; closed epics are in `_bmad-output/.archive/`.

## Policy

- Commit directly to main; never create or propose feature branches, and never push, the user pushes.
- Use conventional commit prefixes (`feat:`, `fix:`, `docs:`, `test:`, `chore:`).
- Never send a non-read request to the GitHub API, and never send the PAT anywhere but `api.github.com` (INV-1, INV-2); tests in `lib/github.test.ts` and `lib/manifest.test.ts` enforce this.
- Never delete original entries from the analyzed page (INV-3); hide or dim them instead.
- Update `README.md` in the same change when user-visible behavior, setup, or commands change.

## Where things are

- Only the background (`entrypoints/background.ts`) holds the PAT and calls GitHub; content scripts never do.
- Shared logic in `lib/`, each module with its test beside it.

## Running and verifying

- `pnpm test` covers `lib/` only; `entrypoints/` is thin wiring with logic in `lib/` (background handlers are in `lib/background.ts`), so verify the wiring and content scripts by loading the build (`pnpm build`, then `.output/chrome-mv3` or `.output/firefox-mv3`).
- Run `pnpm typecheck` as well as `pnpm test`; no CI runs either. It needs `pnpm install` first to generate `.wxt/`.

<!-- /bmad:context -->
