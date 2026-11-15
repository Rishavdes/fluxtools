# FluxTools: private deployment versus public source

## What these changes do — and do not do
Your deployment's original private .env files, credentials, stored tokens, databases and user files have NOT been deleted. Root .gitignore prevents common sensitive/runtime paths from being added by a new git add. Existing production routes and frontend structure remain. This is not a certificate that the repository is secret-free or localhost auth is complete.

Every self-hosting installation needs its own persistent JWT/encryption keys, empty local database and user authorizations. Do not distribute FluxTools owner's secrets or production users' tokens. GitHub app client ID is public; client secret is private. Device flow does not require shipping the owner's client secret. Social login requiring a client secret must use an app configured by that self-hoster, or a separately designed approved public-client flow.

## Ports
- Frontend: http://localhost:5174
- Python backend: http://127.0.0.1:8000
- Existing Vite /api and /v1 proxies still forward to backend8000.

Vite now has strictPort:true. If5174 is busy, it exits rather than silently using a different OAuth origin. Terminal prints process-identification commands and this document's name. This affects local dev, not production builds.

### If a port is busy
1. If you started the other application, return to that terminal and press Ctrl+C.
2. Otherwise identify the owning process:
   - Linux/macOS: `lsof -nP -iTCP:5174 -sTCP:LISTEN` (or Linux `ss -ltnp 'sport = :5174'`). Use8000 instead for backend conflicts.
   - Windows: `netstat -ano | findstr :5174`, then inspect PID with `tasklist /FI "PID eq <PID>"`.
3. Stop only a process you recognize and have permission to stop. Do not blindly force-kill unrelated services.
4. Run the original dev command again: `npm run dev`.

A deliberate alternate frontend port is possible with `npm run dev -- --port 5175`, but update the local FRONTEND_URL, backend CORS allowlist, and registered social OAuth callback where the frontend origin is used. The GitHub start and token exchange must use the SAME configured callback. Don't change production callback entries. This alternate-port setup is not yet end-to-end verified.

Device Flow itself does not use redirect callbacks. Browser GitHub/Google login does. Do not assume a successful GitHub device code means Copilot inference is authorized.

## Before any public push
1. Keep a private backup of .env, database AND matching encryption keys. Never put this backup into the public repository or public Drive link.
2. `git status --short --untracked-files=all` — inspect every proposed file.
3. `git ls-files` — if credentials/user data are already tracked, .gitignore alone is NOT enough. Stop before pushing; remove only reviewed paths from the Git index with `git rm --cached <specific-file>` (local file stays). Never use a broad removal command blindly.
4. If secrets were committed, scan full history and rotate/revoke affected credentials. Deleting the current file does not remove old commits. Coordinate rotation with production environment updates to avoid downtime.
5. Scan source, scripts, tests, assets, documentation and backups for embedded credentials and personal sample data. A .gitignore cannot sanitize code. Tools such as Gitleaks can help; review results without pasting secret values into chat/logs.
6. Run `git diff --cached --name-only` and inspect staged content before committing.
7. Only after cleanup and testing should you create/push the public repo. Do not upload the complete original folder unchanged through GitHub's browser uploader; exclusions are not a safe substitute for reviewing uploads.

## Change status
- Added src/utils/bridgeUrls.js, used by cloudSync.js; original non-loopback base expression retained.
- Added root .gitignore; no runtime data deleted.
- Updated vite.config.js with strict port and terminal guidance; original proxy/PDF plugin preserved.
- Created .bak backups of cloudSync and Vite before edits (ignored by new rules).
- Remaining: integrate all auth/dashboard/playground base helpers; local OAuth state/callback flow; review backend defaults and token ownership; secret/data scan; actual complete localhost launch and inference tests. Do NOT label this folder public-release-ready yet.
