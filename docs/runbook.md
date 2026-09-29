# Runbook

**Owns:** root `package.json` scripts, `.env.example`, `docker-compose*.yml`, `tools/db-doctor`, CI.

## Local setup
```
bun install
bun run infra:up            # Postgres on :5433 (MinIO optional: --profile s3)
cp .env.example .env        # defaults work with AUTH_PROVIDER=dev, STORAGE_PROVIDER=local
bun run db:migrate          # applies migrations (creates one if the schema changed)
bun run db:seed             # categories + "demo" community
bun run dev                 # api :8787, web :5173
```
First admin: sign in on the web (dev provider: any name), then `bun run db:grant-admin <that name>`.
With Clerk: the subject is the Clerk user id.

## Scripts

| Script | Does |
|---|---|
| `check` | typecheck all packages + biome + vitest (CI runs this) |
| `db:migrate` / `db:deploy` / `db:studio` / `db:seed` / `db:generate` | Prisma |
| `db:grant-admin <subject> [--create-dev]` | bootstrap global admin (`--create-dev` also creates a dev-provider user; local/e2e only) |
| `e2e` | Playwright smoke test of the core loop (needs Postgres; starts api + web itself) |
| `db:doctor [--fix]` | consistency report (stale queues, communities without admin, …) |
| `api:routes` | print every route with its tier |
| `triage [--dry] [--limit N]`, `db:export-labels` | AI triage batch |
| `mobile:build`, `mobile:sync` | Capacitor |
| `infra:up` / `infra:down` | local containers |

## Environment variables

| Var | Used by | Values |
|---|---|---|
| `DATABASE_URL` | db, api, tools | Postgres URL |
| `API_PORT`, `API_CORS_ORIGINS`, `API_PUBLIC_URL` | api | port; comma-separated web origins; public base (for `local` storage URLs) |
| `AUTH_PROVIDER` | api | `dev` \| `clerk` |
| `CLERK_SECRET_KEY`, `CLERK_PUBLISHABLE_KEY`, `CLERK_WEBHOOK_SIGNING_SECRET` | api (clerk) | from Clerk dashboard; webhook → `POST /public/webhooks/auth` |
| `STORAGE_PROVIDER` | api, tools | `local` \| `s3` \| `vercel-blob` |
| `STORAGE_LOCAL_DIR` | local | folder |
| `S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_PUBLIC_BASE_URL` | s3 | R2 / MinIO / AWS |
| `BLOB_READ_WRITE_TOKEN` | vercel-blob | from Vercel |
| `PUBLIC_API_BASE_URL` | web | API origin |
| `PUBLIC_AUTH_PROVIDER`, `PUBLIC_CLERK_PUBLISHABLE_KEY` | web | must match the API's provider |
| `PUBLIC_BUILD_TARGET` / `BUILD_TARGET` | web build | `vercel` \| `node` \| `capacitor` |
| `DECISIONS_BASE_URL`, `DECISIONS_API_KEY`, `DECISIONS_MODEL` | triage | System One endpoint (Laya local or Jev) |
| `OLLAMA_BASE_URL`, `OLLAMA_MODEL` | triage | local LLM |

## Deploy

<details><summary>Vercel + Neon + R2 (free tier)</summary>

1. Neon: create DB → `DATABASE_URL`. Run `bun run db:deploy` from your machine (or a CI step).
2. Cloudflare R2: bucket + public access → `STORAGE_PROVIDER=s3`, `S3_*` (endpoint `https://<account>.r2.cloudflarestorage.com`, region `auto`).
3. Clerk: app → keys; add webhook for `user.deleted`/`user.updated`.
4. Vercel project for `apps/api`: Root Directory `apps/api`, enable *Include source files outside of the Root Directory*, framework auto-detects Hono (`src/index.ts` default-exports the app; the `build` script runs `prisma generate`). Second project for `apps/web` (SvelteKit, Root Directory `apps/web`). Set env vars per table above; `API_CORS_ORIGINS` = web origin.
</details>

<details><summary>Self-hosted (Coolify / VPS)</summary>

`docker compose up -d` with a `.env` (see `docker-compose.yml`). Web is built with `BUILD_TARGET=node`.
Run `bun run db:deploy` against the container DB. Put a reverse proxy with TLS in front.
</details>

## Routine operations
- Orphan/consistency check: `bun run db:doctor` (should print "All clear"). Add a check in `tools/db-doctor/src/checks.ts` when a new failure mode appears.
- Stuck review queues: the staff UI; or `db:doctor` for aging counts.
- Rename the project: replace `@tercero/` (package names), `tercero` in `docker-compose*.yml`/`.env.example`/app titles, `app.tercero` in `mobile/capacitor.config.ts`, and the folder name. No code depends on the name.
- Migrate away from Clerk: implement `packages/auth/src/providers/<new>.ts`, add it to `factory.ts`, add a web bridge in `apps/web/src/lib/auth/providers/`, backfill `User.authProvider/authSubject` by email match, flip env. See ADR-0002.
