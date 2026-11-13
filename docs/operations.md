# Operations

Code: root scripts, `.env.example`, `docker-compose*.yml`, `apps/*/Dockerfile`, `mobile/`, `tools/db-doctor`, CI.
Local setup is in the README.

## Environment variables
One `.env` at the repo root (`cp .env.example .env`). The spec is `packages/config/src/spec.ts`; code reads values
through `readVar` / `requireVar` from `@tercero/config`, never `process.env`. The example file and the tables below
are generated (`bun run docs:generate`) and `bun run check` fails when they drift.

<!-- gen:config -->
### Database

| Variable | Required | Default | Used by | Description |
|---|---|---|---|---|
| `DATABASE_URL` | yes | — | db, api, tools | Postgres connection string. |

### API

| Variable | Required | Default | Used by | Description |
|---|---|---|---|---|
| `NODE_ENV` | no | — | api | Set by the platform / Dockerfile, never in `.env`. `production` refuses the dev auth provider and localhost URLs. |
| `API_PORT` | no | `8787` | api | Port for the Bun/Docker server (`src/serve.ts`). Ignored on Vercel. |
| `API_PUBLIC_URL` | no | `http://localhost:8787` | api | Public base URL of the API; used to build file URLs for the `local` storage provider (required in production when it is used). |
| `API_CORS_ORIGINS` | no | `http://localhost:5173` | api | Comma-separated browser origins allowed to call the API. Capacitor origins are always allowed. |

### Auth

| Variable | Required | Default | Used by | Description |
|---|---|---|---|---|
| `ADMIN_EMAILS` | no | — | api | Comma-separated emails. A signed-in user with one of these emails, verified by the sign-in provider, becomes ADMIN. Never works with the `dev` provider. |
| `AUTH_PROVIDER` | no | `dev` | api | `dev` (header `x-dev-user`; refused unless every `API_CORS_ORIGINS` entry is localhost or a private-network address) or `clerk`. Must match `PUBLIC_AUTH_PROVIDER`. |
| `CLERK_SECRET_KEY` | when AUTH_PROVIDER=clerk | — (secret) | api | Clerk backend key. |
| `CLERK_PUBLISHABLE_KEY` | when AUTH_PROVIDER=clerk | — | api | Clerk publishable key (server side; the web uses the PUBLIC_ copy). |

### Storage

| Variable | Required | Default | Used by | Description |
|---|---|---|---|---|
| `STORAGE_PROVIDER` | no | `local` | api, tools | `local` (disk, served by the API; Docker/VPS only) or `s3` (R2 / MinIO / AWS; use this on Vercel). |
| `STORAGE_LOCAL_DIR` | no | `./data/uploads` | api, tools | Upload folder for the `local` provider. |
| `S3_ENDPOINT` | when STORAGE_PROVIDER=s3 | — | api, tools | S3-compatible endpoint, e.g. `https://<account>.r2.cloudflarestorage.com` or `http://localhost:9000`. |
| `S3_REGION` | no | `auto` | api, tools | Region; `auto` for R2 and MinIO. |
| `S3_BUCKET` | when STORAGE_PROVIDER=s3 | — | api, tools | Bucket name. |
| `S3_ACCESS_KEY_ID` | when STORAGE_PROVIDER=s3 | — | api, tools | Access key. |
| `S3_SECRET_ACCESS_KEY` | when STORAGE_PROVIDER=s3 | — (secret) | api, tools | Secret key. |
| `S3_PUBLIC_BASE_URL` | when STORAGE_PROVIDER=s3 | — | api, tools | Public URL prefix for objects (bucket public URL or CDN). |

### Email

| Variable | Required | Default | Used by | Description |
|---|---|---|---|---|
| `EMAIL_PROVIDER` | no | `log` | api, tools | `log` (print to the API console) or `resend`. In-app notifications work either way; this only controls email. |
| `RESEND_API_KEY` | when EMAIL_PROVIDER=resend | — (secret) | api, tools | Resend API key (resend.com → API Keys). |
| `EMAIL_FROM` | no | `Tercero <no-reply@localhost>` | api, tools | Sender address; its domain must be verified in Resend (production refuses the localhost default). |

### Web

| Variable | Required | Default | Used by | Description |
|---|---|---|---|---|
| `PUBLIC_API_BASE_URL` | no | `http://localhost:8787` | web | API origin the browser and the Capacitor app call. |
| `PUBLIC_WEB_ORIGIN` | no | `http://localhost:5173` | web, api | Public origin of the website. Used for share links (the native app has no web origin of its own) and by the API for links in emails, so set it on both. |
| `PUBLIC_AUTH_PROVIDER` | no | `dev` | web | `dev` or `clerk`; must match the API. |
| `PUBLIC_CLERK_PUBLISHABLE_KEY` | when PUBLIC_AUTH_PROVIDER=clerk | — | web | Clerk publishable key for the browser SDK. |
| `PUBLIC_BUILD_TARGET` | no | `vercel` | web, web-build | Runtime hint matching `BUILD_TARGET`; `capacitor` turns SSR off. |
| `BUILD_TARGET` | no | `vercel` | web-build | Adapter: `vercel`, `node` (Docker) or `capacitor` (static SPA for the native app). |

### AI triage

| Variable | Required | Default | Used by | Description |
|---|---|---|---|---|
| `DECISIONS_BASE_URL` | no | — | tools | System One endpoint: `laya-serve` locally or `https://api.typesafe.ai` (Jev). Unset = triage uses rules only. |
| `DECISIONS_API_KEY` | no | — (secret) | tools | Bearer token for the decision endpoint (Jev). Empty for local Laya. |
| `DECISIONS_MODEL` | no | — | tools | Model name passed to the endpoint, if it supports several. |
| `OLLAMA_BASE_URL` | no | — | tools | Ollama server for text extraction. Unset = disabled. |
| `OLLAMA_MODEL` | no | `gemma4:e2b` | tools | Ollama model tag. |
<!-- /gen -->

## Deploy

In production (`NODE_ENV=production`, which Vercel and the Dockerfile set) the API refuses to start with
`AUTH_PROVIDER=dev` or with `PUBLIC_WEB_ORIGIN` / `API_CORS_ORIGINS` / `API_PUBLIC_URL` (local storage) /
`EMAIL_FROM` (resend) still on their localhost defaults; the error names the variables. Never put `NODE_ENV` in `.env`.

<details><summary>Free tier: Vercel + Neon + R2 + Clerk</summary>

1. Neon → `DATABASE_URL` (use the **pooled** connection string; each function instance opens its own pool).
   Run `bun run db:deploy` from your machine against it before each deploy that adds a migration.
2. Cloudflare R2 bucket with public access → `STORAGE_PROVIDER=s3`, `S3_*` (endpoint `https://<account>.r2.cloudflarestorage.com`, region `auto`).
   `local` storage does not work on Vercel (read-only disk).
3. Clerk app → keys (no webhook). Accounts are deleted in the app (Me → Settings, or Admin → Users), which also
   deletes them in Clerk. Changes made in Clerk's dashboard are fine: email and names are picked up within a day,
   and an account deleted there shows up under Admin → Maintenance → *Accounts deleted at the sign-in provider*,
   where you delete it here too (until then it keeps its name and email).
4. Resend → `EMAIL_PROVIDER=resend`, `RESEND_API_KEY`, `EMAIL_FROM` on a verified domain (or keep `log`).
5. Vercel project **api**: Root Directory `apps/api`, enable *Include source files outside of the Root Directory*.
   Hono is auto-detected (`src/index.ts` default-exports the app; `build` runs `prisma generate`; Node runtime).
   Env: the api/tools rows of the table, `AUTH_PROVIDER=clerk`, `API_CORS_ORIGINS` = web origin, `PUBLIC_WEB_ORIGIN`.
6. Vercel project **web**: Root Directory `apps/web` (SvelteKit). Env: every `PUBLIC_*` row (they are baked in at build time).
7. First admin: sign in once on the live site, then `DATABASE_URL=<prod> bun run db:grant-admin <Clerk user id>`.
</details>

<details><summary>Self-hosted: Docker / Coolify / VPS</summary>

`docker compose up -d --build` with a `.env` next to it: `POSTGRES_PASSWORD`, the Clerk keys, `API_PUBLIC_URL`,
`API_CORS_ORIGINS`, `PUBLIC_API_BASE_URL`, `PUBLIC_WEB_ORIGIN` (the `PUBLIC_*` ones are baked into the web image).
The api container runs `db:deploy` before serving and stores uploads on the `uploads` volume; web waits until the
api healthcheck (`/public/health`) passes. Put a TLS reverse proxy in front of `:3000` (web) and `:8787` (api).
First admin: `docker compose exec api bun run db:grant-admin <Clerk user id>`.
</details>

## Mobile

**How it works, in plain terms.** There is no separate mobile codebase. `bun run mobile:build` compiles the
SvelteKit app into plain HTML/JS (`apps/web/build-capacitor`). Capacitor wraps that folder in a native shell: an
Xcode project (iOS) or a Gradle project (Android) whose only screen is a full-size web view that loads the
bundle from disk and calls your API over HTTPS. "Compiling the app" is therefore: build the web bundle →
`cap sync` copies it into the native project → the native toolchain compiles the shell.

| Platform | Toolchain | What you get | How to install it |
|---|---|---|---|
| Android | Java 21 + Android SDK (Gradle) | `app-debug.apk`, signed with a throwaway debug key | copy to the phone, allow "unknown sources", tap it |
| iOS | Xcode on macOS | unsigned `.ipa` (a zip of `App.app`) | Apple only runs signed apps: a sideloader (iLoader, AltStore, Sideloadly) signs it with **your** Apple ID. Free Apple IDs: app expires after 7 days, ≤ 3 apps; a $99/yr developer account removes that |

**The GitHub workflow does all of it** (`.github/workflows/mobile.yml`): *Actions → mobile → Run workflow*, enter the
API URL and website origin (share links use it), download the two artifacts. It also runs on `v*` tags.

Local, if you have the tools: `PUBLIC_API_BASE_URL=https://… bun run mobile:prepare` (or `… mobile:prepare ios`),
then `bun run --cwd mobile open:ios` / `open:android` and press Run. After web-only changes, `bun run mobile:sync`.

**You never edit Xcode or Android Studio files.** `mobile/ios` and `mobile/android` are generated output
(git-ignored); `mobile:prepare` deletes and recreates them (`mobile/scripts/prepare.sh`):

| Step | Tool (Capacitor's recommended one) | Configured in |
|---|---|---|
| Create the native projects | `cap add` | `mobile/capacitor.config.ts` (app id, name, splash fallback) |
| Permission prompts, `tercero://` link scheme | [Trapeze](https://trapeze.dev) | `mobile/native.yaml` |
| App icon + splash, every size | [`@capacitor/assets`](https://github.com/ionic-team/capacitor-assets) "easy mode" | `mobile/assets/logo.svg` + brand color |
| Copy the web bundle + plugins in | `cap sync` | — |

Native plugins (app/back button + links, status-bar, splash-screen, share, geolocation, filesystem) are listed in both
`mobile/package.json` and `apps/web/package.json` and used only through `apps/web/src/lib/platform`. They have
web implementations too, so the same call works in the browser. Adding a plugin: `bun add` it in both packages,
use it from `$lib/platform`, and put any permission it needs in `native.yaml`.

Changed the logo? `bun run mobile:web-icons` regenerates the website's PWA icons + manifest (commit those);
native icons are regenerated by every `mobile:prepare`.

**PWA / offline.** The website is installable (`static/manifest.webmanifest`, icons from `@capacitor/assets`) and
registers SvelteKit's service worker (`apps/web/src/service-worker.ts`) for the app shell; the native build skips
it (its files are on the device). Public API responses you've viewed are kept in localStorage
(`$lib/api/offline-cache.ts`) and shown with an offline banner when the network is gone, on web and native alike;
signing out clears that cache. Service-worker caches are versioned per deploy.

**Not done yet (needs paid accounts):** push notifications (APNs requires the $99/yr Apple program; see
[decisions](decisions.md#0011)), App Store / Play Store releases (signing keys, store listings), and
universal/app links (`https://` links opening the app need a verified domain file).

Keep it working: no `+page.server.ts` / form actions; API allows Capacitor origins (`middleware/cors.ts`);
Clerk OAuth providers need a custom URL scheme redirect (email/password works as-is).

## CI
`.github/workflows/check.yml`: job `check` (Postgres service, `.env` from the example, `db:generate` + `db:deploy`,
`bun run check`, then a `BUILD_TARGET=node` web build) and job `e2e` (same plus seed, Chromium, `bun run e2e`). Both
must pass on `main` and PRs. The mobile workflow stops early if the API URL, web origin or Clerk key is missing.

## Routine
- **Admin → Maintenance** — checks for drift caused outside the app: accounts deleted in the sign-in provider's
  dashboard, photos whose file was deleted from the storage bucket, and stored files no photo refers to. Run them now and then, and after editing
  either dashboard by hand. Each is read-only; you delete what it finds one record at a time.
- `bun run db:doctor` — consistency report (aging queues, communities without an admin, …); `--fix` applies the unambiguous repairs. Add a check to
  `tools/db-doctor/src/checks.ts` when a new failure mode shows up. Orphans are prevented by FK cascades, not by scripts.
- `bun run e2e` — browser smoke test of the core loop; CI runs it too. First time: `bunx playwright install chromium` in `apps/web`.
- Rename the project: replace `@tercero/` (package names), `tercero` in compose files / `.env.example` / titles,
  `app.tercero` in `mobile/capacitor.config.ts`, the localStorage keys `tercero:*` in `apps/web/src/lib` (users' saved
  state resets), the folder.
- Swap auth provider: add `packages/auth/src/providers/<new>.ts` + a factory case + a web bridge in
  `apps/web/src/lib/auth/providers/`; backfill `User.authProvider/authSubject` by email; flip env. See [decisions](decisions.md#0002).
- Local quirks: Docker Postgres is on **5433** (5432 was taken); MinIO for trying `s3` locally is optional (`--profile s3`).
  Dev auth boots only when every `API_CORS_ORIGINS` entry is localhost or a private-network address (so phone testing over the LAN works).
