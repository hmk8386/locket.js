# Agent instructions — locket.js

## Always update the docs website in the same change (non-negotiable)

The website at locket.js.org is served from the `docs/` folder in this
repository (Docsify, see `docs/index.html`). Past releases shipped code
first and synced docs later (or never); that is the bug this rule exists
to prevent.

Whenever a session changes the public API, behaviour, errors, or the
package version, update the docs website **in the same session and before
the release commit**. Do not finish with "docs TODO" and do not wait to be
reminded. A change is not done until the docs match the code.

### Docs checklist for every feature / version change

1. **Version strings** — grep the previous version under `docs/` and bump
   every hit. Known places:
   - `docs/index.html` — JSON-LD `"softwareVersion"` and the sidebar
     `vX.Y.Z` release link
   - `docs/home.md` — hero version
   - `docs/getting-started/installation.md` — "current release is …"
   - `docs/FEATURES.md` / `docs/FEATURES_VI.md` — header version line
2. **API catalog (EN + VI, always both)** — `docs/FEATURES.md` and
   `docs/FEATURES_VI.md`: architecture tree, `LocketClient` table,
   `DeviceProfile` / `SessionManager` tables, packaging section.
3. **API reference** — the affected pages in `docs/api/` (`client.md`,
   `device.md`, `session.md`, `types.md`, module pages) including
   constructor options, properties, methods and error behaviour.
4. **Guides** — the affected pages in `docs/guides/` (friends, device,
   moments, chat, user, …) and `docs/troubleshooting.md` when a new
   failure mode appears. Mirror EN/VI pages when both exist.
5. **README.md / README_VI.md** — only if install instructions or feature
   claims changed; grep both for the old version / changed feature names.
6. **Types** — keep `index.d.ts` in sync with new/changed public API in
   the same commit; docs and types must never disagree.

### Release flow

1. Run `npm test` and `npm run lint`. On Windows PowerShell, if npm is
   blocked by the execution policy, use `cmd /c "npm test"`.
2. `npm pack --dry-run` — confirm new source files (e.g. a new `lib/*.js`)
   are inside the tarball (`files` in `package.json` includes `lib/`).
3. Check what is already published before choosing a version:
   `npm view locket.js version`. Never try to publish the same version
   twice.
4. Commit the feature code **with its docs sync** first. Then bump with
   `npm version patch --no-git-tag-version` (updates `package.json` and
   `package-lock.json` only) and commit as
   `chore: prepare npm release X.Y.Z`.
5. Tag following the latest convention (`0.0.6`, no `v` prefix — check
   `git tag` first), push `main` and the tag.
6. Publish only when actually logged in: run `npm whoami` first; a `401`
   means stop and have the maintainer run `npm login`, then
   `npm publish`. There is no publish workflow in GitHub Actions
   (`.github/workflows/test.yml` only runs tests).
7. After publishing, verify with `npm view locket.js version`.

### Working agreements

- Conventional-commit style subjects (`feat:`, `fix:`, `docs:`, `chore:`),
  matching `git log`.
- Verify fixes by running the tests, not by reading alone. Note in the
  final summary when something could not be verified (e.g. live API calls
  that need real credentials).
- Never commit session files, tokens or credentials. The Firebase API key
  already in `lib/session.js` / `lib/appcheck.js` is the public iOS key
  from the official app, not a secret.
