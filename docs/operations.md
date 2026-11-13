# Operations

Code: root scripts, `.env.example`, `docker-compose*.yml`, `apps/*/Dockerfile`, `mobile/`, `tools/db-doctor`, CI.
Read the README for the local setup.

## Environment variables
Keep one `.env` at the repo root (`cp .env.example .env`). The spec is `packages/config/src/spec.ts`. Code reads
values through `readVar` / `requireVar` from `@tercero/config`, never `process.env`. `bun run docs:generate`
generates the example file and the tables below. `bun run check` fails when they drift.

<!-- gen:config -->
### Database

| Variable | Required | Default | Used by | Description |
|---|---|---|---|---|
| `DATABASE_URL` | yes | — | db, api, tools | Postgres connection string. |
| `DATABASE_URL_UNPOOLED` | no | — | db | Direct (not pooled) connection string. Migrations use it when set. Neon's Vercel integration sets it. Without it, migrations use `DATABASE_URL`, which must then not be a pooled connection. |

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
| `STORAGE_PROVIDER` | no | `local` | api, tools | `local` (disk, served by the API; Docker/VPS only) or `s3` (any S3-compatible bucket: Garage, R2, B2, MinIO, AWS; use this on Vercel). |
| `STORAGE_LOCAL_DIR` | no | `./data/uploads` | api, tools | Upload folder for the `local` provider. |
| `S3_ENDPOINT` | when STORAGE_PROVIDER=s3 | — | api, tools | S3-compatible endpoint, e.g. `https://<account>.r2.cloudflarestorage.com` or `http://localhost:9000`. |
| `S3_REGION` | no | `auto` | api, tools | Region; use `auto` or `garage` or `us-east-1` as your service says. |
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
| `PUBLIC_API_BASE_URL` | no | `http://localhost:8787` | web | API base URL the browser and the Capacitor app call. On Vercel: `/api` (same origin). For Docker or the mobile build: the full URL, e.g. `https://example.com/api` or `https://api.example.com`. |
| `PUBLIC_WEB_ORIGIN` | no | `http://localhost:5173` | web, api | Public origin of the website. Used for share links (the native app has no web origin of its own) and by the API for links in emails, so set it on both. |
| `PUBLIC_AUTH_PROVIDER` | no | `dev` | web | `dev` or `clerk`; must match the API. |
| `PUBLIC_CLERK_PUBLISHABLE_KEY` | when PUBLIC_AUTH_PROVIDER=clerk | — | web | Clerk publishable key for the browser SDK. |
| `PUBLIC_MAP_TILE_URL` | no | — | web, web-build | Map tile URL template, for example `https://tiles.example.com/{z}/{x}/{y}.png`. Unset uses the public OpenStreetMap server, which is for light use only. Set a tile service before real traffic. |
| `PUBLIC_MAP_ATTRIBUTION` | no | — | web, web-build | HTML credit line for the tile service. Required by most services. Pair it with `PUBLIC_MAP_TILE_URL`. |
| `PUBLIC_BUILD_TARGET` | no | `vercel` | web, web-build | Runtime hint matching `BUILD_TARGET`; `capacitor` turns SSR off. |
| `BUILD_TARGET` | no | `vercel` | web-build | Adapter: `vercel`, `node` (Docker) or `capacitor` (static SPA for the native app). |

### AI triage

| Variable | Required | Default | Used by | Description |
|---|---|---|---|---|
| `DECISIONS_BASE_URL` | no | — | tools | System One endpoint: Ollama 0.40.9+ (`http://localhost:11434`, a decision model such as `d3`), `laya-serve`, or `https://api.typesafe.ai` (Jev). Unset = triage uses rules only. |
| `DECISIONS_API_KEY` | no | — (secret) | tools | Bearer token for the decision endpoint (Jev). Empty for local Ollama or Laya. |
| `DECISIONS_MODEL` | no | — | tools | Model name passed to the endpoint, if it supports several. |
| `OLLAMA_BASE_URL` | no | — | tools | Ollama server for text extraction. Unset = disabled. |
| `OLLAMA_MODEL` | no | `gemma4:e2b` | tools | Ollama model tag. |
<!-- /gen -->

## Deploy

Vercel and the Dockerfile set `NODE_ENV=production`. In production, the API refuses `AUTH_PROVIDER=dev`. It also
refuses localhost defaults of `PUBLIC_WEB_ORIGIN`, `API_CORS_ORIGINS`, `API_PUBLIC_URL` (local storage) and
`EMAIL_FROM` (resend). The error names the variables. Never put `NODE_ENV` in `.env`.

<details><summary>Free tier: Vercel + Neon + an S3 bucket + Clerk</summary>

1. Neon → set `DATABASE_URL` on the api project for the **Production** environment only. Use the **pooled**
   connection string; each function instance opens its own pool. Also set `DATABASE_URL_UNPOOLED` to the direct
   string (Neon's Vercel integration does this). Migrations need a direct connection. The production build applies migrations and category
   data by itself (`scripts/migrate-on-deploy.sh`). Preview builds and builds without `DATABASE_URL` skip it.
2. An S3-compatible bucket with public read → `STORAGE_PROVIDER=s3`, `S3_*`. Your own Garage works if the internet can reach it (see the table below). R2 and B2 need nothing at home.
   `local` storage does not work on Vercel (read-only disk).
3. Clerk app → keys (no webhook). Delete accounts in the app (Me → Settings, or Admin → Users); this also deletes
   them in Clerk. Changes in the Clerk dashboard are safe: the app picks up email and names within a day. An account
   deleted there shows under Admin → Maintenance → *Accounts deleted at the sign-in provider*. Delete it here too;
   it keeps its name and email until then.
4. Resend → `EMAIL_PROVIDER=resend`, `RESEND_API_KEY`, `EMAIL_FROM` on a verified domain (or keep `log`).
5. One Vercel project, using Vercel Services (beta). The root `vercel.json` defines two services: **web** (`apps/web`,
   SvelteKit) and **api** (`apps/api`, Hono). The api answers under `/api` (`apps/api/src/index.ts`); the web serves
   everything else. Import the repository with Root Directory `.`, and enable *Include source files outside of the
   Root Directory*. Both services share one set of env vars: the api/tools rows of the table, `AUTH_PROVIDER=clerk`,
   `PUBLIC_API_BASE_URL=/api`, `PUBLIC_WEB_ORIGIN` = the site origin, and every other `PUBLIC_*` row (the build bakes them in).
   One origin means no CORS for the website. `API_CORS_ORIGINS` can stay at its default.
6. The mobile build calls the API from another origin. Build it with `PUBLIC_API_BASE_URL=https://<your domain>/api`.
7. First admin: set `ADMIN_EMAILS` to your email. Sign in once with that verified email.
</details>

<details><summary>Self-hosted: Docker / Coolify / VPS</summary>

Run `docker compose up -d --build` with a `.env` next to it. The file needs `POSTGRES_PASSWORD`, the Clerk keys,
`API_PUBLIC_URL`, `API_CORS_ORIGINS`, `PUBLIC_API_BASE_URL` and `PUBLIC_WEB_ORIGIN`. The web image bakes in the
`PUBLIC_*` ones. The api container runs `db:bootstrap` (migrations and categories) before it serves. Uploads go to
the `uploads` volume. Web waits until the api healthcheck (`/public/health`) passes. Put a TLS reverse proxy in
front of `:3000` (web) and `:8787` (api).
First admin: set `ADMIN_EMAILS` to your email, then sign in once with that verified email.
</details>

<details><summary>Backups</summary>

A GitHub Actions job (`.github/workflows/backup.yml`) backs up the database every day. It runs `scripts/backup.sh`:
`pg_dump`, then an upload to an S3 bucket. Nothing runs on your own machines.

1. Create a **private** bucket for backups. A dump holds emails, so never use the public photo bucket.
2. In the repository, open *Settings → Secrets and variables → Actions*. Add these secrets: `DATABASE_URL`,
   `BACKUP_S3_BUCKET`, `BACKUP_S3_ENDPOINT`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_DEFAULT_REGION`.
3. Open *Actions → backup → Run workflow* once. Check that a file appears in the bucket.

The job deletes dumps older than 30 days (`KEEP_DAYS`). To restore into an empty database, run
`gunzip -c tercero-<date>.sql.gz | psql -v ON_ERROR_STOP=1 "$DATABASE_URL"`. This was tested: a dump restored with the same
row counts, and the search column came back. Restore into a new Neon branch or a scratch database first, and check
the counts, before you point the app at it.
Any S3 service works (Garage, R2, Backblaze B2, AWS). Neon also keeps its own short restore window.
</details>

<details><summary>Photo storage: which service?</summary>

Vercel has no disk, so photos need an object store that the API reaches over the internet. Browsers load photos
directly from the store, so it also needs a public read URL. Every S3-compatible service works with
`STORAGE_PROVIDER=s3`; only the `S3_*` values change.

| Service | Free tier | Notes |
|---|---|---|
| Garage (self-hosted) | Free | Works today. The internet must reach it, through a tunnel or port forward. Put a CDN in front for caching. |
| Cloudflare R2 | 10 GB, no download fees | Nothing to run at home. Includes a CDN. |
| Backblaze B2 | 10 GB | Free downloads through the Cloudflare partnership. |

If the store is down, place pages still load. Photos show the category tile, and an upload returns a clear 503
message. To add a service that does not speak S3 (for example Vercel Blob), add one file under
`packages/storage/src/providers/` and one `case` in `factory.ts`.
</details>

## Mobile

**How it works.** There is no separate mobile codebase. `bun run mobile:build` compiles the SvelteKit app into
plain HTML/JS (`apps/web/build-capacitor`). Capacitor wraps that folder in a native shell: an Xcode project (iOS)
or a Gradle project (Android). Its only screen is a full-size web view. The web view loads the bundle from disk
and calls your API over HTTPS. "Compiling the app" has three steps. Build the web bundle. `cap sync` copies it into
the native project. The native toolchain then compiles the shell.

| Platform | Toolchain | What you get | How to install it |
|---|---|---|---|
| Android | Java 21 + Android SDK (Gradle) | `app-debug.apk`, signed with a throwaway debug key | copy to the phone, allow "unknown sources", tap it |
| iOS | Xcode on macOS | unsigned `.ipa` (a zip of `App.app`) | Apple only runs signed apps: a sideloader (iLoader, AltStore, Sideloadly) signs it with **your** Apple ID. Free Apple IDs: app expires after 7 days, ≤ 3 apps; a $99/yr developer account removes that |

**The GitHub workflow does all of it** (`.github/workflows/mobile.yml`): *Actions → mobile → Run workflow*. Enter
the API URL and website origin (share links use it), then download the two artifacts. The workflow also runs on
`v*` tags.

Local, if you have the tools: run `PUBLIC_API_BASE_URL=https://… bun run mobile:prepare` (or `… mobile:prepare ios`).
Then run `bun run --cwd mobile open:ios` / `open:android` and press Run. After web-only changes, run
`bun run mobile:sync`.

**You never edit Xcode or Android Studio files.** `mobile:prepare` generates `mobile/ios` and `mobile/android`
(git-ignored). It deletes and recreates them (`mobile/scripts/prepare.sh`):

| Step | Tool (Capacitor's recommended one) | Configured in |
|---|---|---|
| Create the native projects | `cap add` | `mobile/capacitor.config.ts` (app id, name, splash fallback) |
| Permission prompts, `tercero://` link scheme | [Trapeze](https://trapeze.dev) | `mobile/native.yaml` |
| App icon + splash, every size | [`@capacitor/assets`](https://github.com/ionic-team/capacitor-assets) "easy mode" | `mobile/assets/logo.svg` + brand color |
| Copy the web bundle + plugins in | `cap sync` | — |

Native plugins (app/back button + links, status-bar, splash-screen, share, geolocation, filesystem) are listed in both
`mobile/package.json` and `apps/web/package.json`. Use them only through `apps/web/src/lib/platform`. They have
web implementations too, so the same call works in the browser. To add a plugin: `bun add` it in both packages,
use it from `$lib/platform`, and put its permission in `native.yaml`.

Changed the logo? `bun run mobile:web-icons` regenerates the website's PWA icons + manifest (commit those).
Every `mobile:prepare` regenerates the native icons.

**PWA / offline.** The website is installable (`static/manifest.webmanifest`, icons from `@capacitor/assets`) and
registers SvelteKit's service worker (`apps/web/src/service-worker.ts`) for the app shell. The native build skips
the service worker; its files are on the device. The app keeps viewed public API responses in localStorage
(`$lib/api/offline-cache.ts`). It shows an offline banner when the network is gone, on web and native alike.
Signing out clears that cache. The service-worker caches are versioned per deploy.

**Not done yet (needs paid accounts):**
- Push notifications: APNs needs the $99/yr Apple program; see [decisions](decisions.md#0011).
- App Store / Play Store releases: signing keys and store listings.
- Universal/app links: `https://` links need a verified domain file.

Keep it working. Do not add `+page.server.ts` or form actions. The API allows Capacitor origins
(`middleware/cors.ts`). Clerk OAuth providers need a custom URL scheme redirect; email/password works as-is.

## CI
`.github/workflows/check.yml` has two jobs. Job `check`: Postgres service, `.env` from the example, `db:generate` + `db:deploy`,
`bun run check`, then a `BUILD_TARGET=node` web build. Job `e2e`: the same steps plus seed, Chromium, `bun run e2e`.
Both jobs must pass on `main` and on PRs. The mobile workflow stops early if the API URL, web origin or Clerk key is missing.

## Routine
- **Admin → Maintenance** — finds drift caused outside the app. It reports accounts deleted in the sign-in provider's
  dashboard, photos whose file is missing from the storage bucket, and stored files that no photo uses. Run the
  checks now and then, and after you edit either dashboard by hand. Each check is read-only. Delete what it finds
  one record at a time.
- `bun run db:doctor` — consistency report (aging queues, communities without an admin, …). `--fix` applies the unambiguous repairs. Add a check to
  `tools/db-doctor/src/checks.ts` when a new failure mode shows up. FK cascades in the database prevent orphans.
- `bun run e2e` — browser smoke test of the core loop; CI runs it too. First time: run `bunx playwright install chromium` in `apps/web`.
- Rename the project. Replace `@tercero/` (package names) and `tercero` in compose files / `.env.example` / titles.
  Replace `app.tercero` in `mobile/capacitor.config.ts` and the localStorage keys `tercero:*` in `apps/web/src/lib`;
  users' saved state resets. Then rename the folder.
- Swap auth provider: add `packages/auth/src/providers/<new>.ts`, a factory case, and a web bridge in
  `apps/web/src/lib/auth/providers/`. Backfill `User.authProvider/authSubject` by email, then flip env. See [decisions](decisions.md#0002).
- Local quirks: Docker Postgres is on **5433** (5432 was taken). MinIO for trying `s3` locally is optional (`--profile s3`).
  Dev auth boots only when every `API_CORS_ORIGINS` entry is localhost or a private-network address, so phone testing over the LAN works.
