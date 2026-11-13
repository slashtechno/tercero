# Deploying

Two supported setups: the **free tier** (Vercel, Neon, an S3 bucket, Clerk) and **self-hosted** (Docker). Neither needs
manual SQL. The deploy applies migrations and category data. Every setting is in [configuration](configuration.md). The
mobile app is in [mobile](mobile.md).

## What happens on each deploy
1. The API build runs `scripts/migrate-on-deploy.sh`: `prisma generate`, then `db:bootstrap` (apply migrations, upsert
   categories). It is skipped for preview builds and when `DATABASE_URL` is unset, so a pull request cannot change the
   production database.
2. The web build bakes in every `PUBLIC_*` variable.
3. New code goes live. There is no step to run by hand. To roll back, redeploy the previous build in Vercel. A
   migration is not undone: write a new migration to change the schema back.

## Free tier
Do these once, in order. Set variables for the **Production** environment.

1. **Neon.** Create a database. Set `DATABASE_URL` (pooled string) and `DATABASE_URL_UNPOOLED` (direct string; Neon's
   Vercel integration sets both). Migrations use the direct one.
2. **Bucket.** Create an S3-compatible bucket with public read. Set `STORAGE_PROVIDER=s3` and the `S3_*` values.
   [photos](photos.md#storage) compares services. `local` storage does not work on Vercel.
3. **Clerk.** Create an app. Set the Clerk keys and `AUTH_PROVIDER=clerk`. There is no webhook to configure.
4. **Email (optional).** Set `EMAIL_PROVIDER=resend`, `RESEND_API_KEY`, and `EMAIL_FROM` on a verified domain. Without
   it, emails are only printed to the log ([email](email.md)).
5. **Vercel.** Import the repository as one project with Root Directory `.`, and enable *Include source files outside of
   the Root Directory*. The root `vercel.json` defines two services, `web` (`apps/web`) and `api` (`apps/api`, served
   under `/api`). Both share one set of variables. Set `PUBLIC_API_BASE_URL=/api` and `PUBLIC_WEB_ORIGIN` to the site's
   origin. The website and API share one origin, so `API_CORS_ORIGINS` can stay at its default. Vercel Services is in
   beta. If it fails you, [decision 0024](decisions.md#0024) lists the two-project fallback.
6. **First admin.** Set `ADMIN_EMAILS` to your email and sign in with that address.
7. **Backups.** Set up the GitHub Action ([operations](operations.md#backups)).

The mobile app calls the API from another origin. Build it with `PUBLIC_API_BASE_URL=https://<your domain>/api`.

## Self-hosted
1. Create `.env` next to `docker-compose.yml` with `POSTGRES_PASSWORD`, the Clerk keys, `API_PUBLIC_URL`,
   `API_CORS_ORIGINS`, `PUBLIC_API_BASE_URL` and `PUBLIC_WEB_ORIGIN`, plus `ADMIN_EMAILS`.
2. Run `docker compose up -d --build`. The API container applies migrations before it serves. The web image bakes in
   the `PUBLIC_*` values, so rebuild it when they change. Photos go to the `uploads` volume unless you set `s3`.
3. Put a TLS reverse proxy in front of web (`:3000`) and the API (`:8787`). The web container waits for the API's
   health check (`/public/health`).

The compose file for local infrastructure is `docker-compose.dev.yml` and is not for production.

## If something outside is down
| Service | What users see |
|---|---|
| Photo storage | Pages load; photos show the category tile; uploads answer 503 |
| Email provider | Reviews still work; the in-app inbox still fills; the email is lost (logged) |
| Sign-in provider | Signed-out browsing works; signing in and member actions fail |
| Database | The app is down |
| Triage model | Nothing: triage is a batch you run by hand |

## Verify after a deploy
- [ ] `GET /api/public/health` returns 200 over HTTPS (on Docker the path is `/public/health`).
- [ ] The build log shows migrations applied. The first deploy also seeds the categories.
- [ ] Sign in with the address in `ADMIN_EMAILS`. The **Staff** and **Admin** tabs appear.
- [ ] Create a community in *Admin → Communities*, then suggest a place and approve it. It appears on the map.
- [ ] Upload a photo and approve it. The photo loads from the bucket URL.
- [ ] Approve something as a second account: the submitter gets the inbox notice (and email if configured).
- [ ] Run *Actions → backup* once. A file appears in the private bucket.

