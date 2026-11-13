# Deploying

How to put the app on the internet. Pick one: the free tier (Vercel, Neon, an S3 bucket) or your own server
(Docker). A deploy needs no manual SQL: migrations and category data run by themselves ([decision 0018](decisions.md#0018)).
Settings are listed in [configuration](configuration.md). The mobile app is in [mobile](mobile.md).

## Free tier: Vercel + Neon + an S3 bucket + Clerk

1. Neon → set `DATABASE_URL` on the project for the **Production** environment only. Use the **pooled**
   connection string; each function instance opens its own pool. Also set `DATABASE_URL_UNPOOLED` to the direct
   string (Neon's Vercel integration does this). Migrations need a direct connection. The production build applies migrations and category
   data by itself (`scripts/migrate-on-deploy.sh`). Preview builds and builds without `DATABASE_URL` skip it.
2. An S3-compatible bucket with public read → `STORAGE_PROVIDER=s3`, `S3_*`. Your own Garage works if the internet can reach it (compare services in [photos](photos.md#which-service-to-use)). R2 and B2 need nothing at home.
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

## Self-hosted: Docker, Coolify or a VPS

Run `docker compose up -d --build` with a `.env` next to it. The file needs `POSTGRES_PASSWORD`, the Clerk keys,
`API_PUBLIC_URL`, `API_CORS_ORIGINS`, `PUBLIC_API_BASE_URL` and `PUBLIC_WEB_ORIGIN`. The web image bakes in the
`PUBLIC_*` ones. The api container runs `db:bootstrap` (migrations and categories) before it serves. Uploads go to
the `uploads` volume. Web waits until the api healthcheck (`/public/health`) passes. Put a TLS reverse proxy in
front of `:3000` (web) and `:8787` (api).
First admin: set `ADMIN_EMAILS` to your email, then sign in once with that verified email.

## Verify after a deploy
- [ ] `GET /api/public/health` returns 200 over HTTPS (on Docker the path is `/public/health`).
- [ ] The build log shows migrations applied. The first deploy also seeds the categories.
- [ ] Sign in with the address in `ADMIN_EMAILS`. The **Staff** and **Admin** tabs appear.
- [ ] Create a community in *Admin → Communities*, then suggest a place and approve it. It appears on the map.
- [ ] Upload a photo and approve it. The photo loads from the bucket URL.
- [ ] Approve something as a second account: the submitter gets the inbox notice (and email if configured).
- [ ] Run *Actions → backup* once. A file appears in the private bucket.

