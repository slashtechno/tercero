# Deploying

From nothing to a live site on the free tier. About an hour, most of it account setup. Nothing here needs manual SQL:
the build applies migrations and category data. For Docker, see the end. Every setting is in
[configuration](configuration.md).

The Vercel Services setup (one project, web and API on one domain) has never run on a real deploy. Expect to fix
something on the first try. If Services fails, [decision 0024](decisions.md#0024) lists the two-project fallback.

## 1. Accounts
| Account | For | Free tier |
|---|---|---|
| [Vercel](https://vercel.com) | hosting the web app and the API | Hobby plan |
| [Neon](https://neon.tech) | Postgres | free project |
| An S3 bucket (optional) | photos (public read). Cloudflare R2, Backblaze B2, or your own Garage if the internet can reach it. Skip it and photos are off | R2 and B2: 10 GB |
| [Clerk](https://clerk.com) | sign-in | free tier |
| [Resend](https://resend.com) | email (optional) | free tier |
| A GitHub repository | the code, CI, and optional backups | free |

## 2. Create the services
1. **Neon:** create a project. Copy two connection strings: the **pooled** one (`DATABASE_URL`) and the **direct** one
   (`DATABASE_URL_UNPOOLED`). Migrations need the direct string.
2. **Bucket (optional):** create a bucket with public read. Note the endpoint, bucket name, an access key and secret, and the
   public URL for objects. ([photos](photos.md#storage) compares services.)
3. **Clerk:** create an application with email sign-in. Copy the publishable key and the secret key. A Clerk
   *production* instance needs a domain you own. Without one, use a *development* instance (`pk_test_` keys) and expect
   a development banner. Check Clerk's current rules; this has not been tested here.
4. **Resend (optional):** verify a sending domain and create an API key. Skip it and email stays in the logs
   ([email](email.md)).

## 3. Create the Vercel project
1. Import the GitHub repository. Set **Root Directory** to `.` and turn on *Include source files outside of the Root
   Directory*. The root `vercel.json` defines two services: `web` (`apps/web`) and `api` (`apps/api`, served under `/api`).
2. Optional: add your own domain. The site's address, the API's allowed origin and `PUBLIC_API_BASE_URL` (`/api`) are
   filled in from Vercel's system variables, so you do not set them. Keep *Automatically expose System Environment
   Variables* on (the default). To use a different address than Vercel's production domain, set `PUBLIC_WEB_ORIGIN` and
   `API_CORS_ORIGINS` yourself.

## 4. Set environment variables
In Vercel → Settings → Environment Variables, for **Production**. The services share them.

| Variable | Value |
|---|---|
| `DATABASE_URL`, `DATABASE_URL_UNPOOLED` | the two Neon strings |
| `AUTH_PROVIDER`, `PUBLIC_AUTH_PROVIDER` | `clerk` |
| `CLERK_SECRET_KEY`, `CLERK_PUBLISHABLE_KEY`, `PUBLIC_CLERK_PUBLISHABLE_KEY` | from Clerk (the two publishable keys are the same value) |
| `ADMIN_EMAILS` | your email. That account becomes admin on first sign-in |
| `STORAGE_PROVIDER` | `s3`, or leave unset to run without photos |
| `S3_ENDPOINT`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_REGION`, `S3_PUBLIC_BASE_URL` | from the bucket |
| `PUBLIC_MAP_TILE_URL`, `PUBLIC_MAP_ATTRIBUTION`, `PUBLIC_GEOCODER_URL` | a tile service and an address-search server, before real traffic (the public OpenStreetMap servers allow light use only) |
| `EMAIL_PROVIDER`, `RESEND_API_KEY`, `EMAIL_FROM` | only for email: `resend`, the key, and an address on your verified domain |

If you set `PUBLIC_WEB_ORIGIN` or `API_CORS_ORIGINS` yourself, use the origin without a trailing slash. The production
API refuses to start while either holds a localhost value, and the error names the variable. A production build
without `PUBLIC_AUTH_PROVIDER` (or without the Clerk key when it is `clerk`) fails with a message that says so.

## 5. Deploy
Trigger a production deploy (push to `main`, or *Redeploy*). The API build runs `scripts/migrate-on-deploy.sh`: it
applies migrations and upserts the categories. Preview deploys skip that step. Read the build log for
`migrate-on-deploy` to confirm it ran.

## 6. First run
1. Open the site, then sign up and sign in with the address in `ADMIN_EMAILS`. The **Staff** and **Admin** tabs appear.
2. *Admin → Communities*: create your first community (name, map centre, radius, time zone).
3. Suggest a place, then approve it under *Staff*. It appears on the map.
4. With a bucket: upload a photo, then approve it. The image loads from the bucket.

## 7. Check it works
- [ ] `GET https://<your domain>/api/public/health` answers 200.
- [ ] You signed in with an address in `ADMIN_EMAILS`. Admin rights are set when the account is created or refreshed
  (up to 24 hours later). If you fixed `ADMIN_EMAILS` after a first sign-in, wait, or delete the account and sign up again.
- [ ] The Staff and Admin tabs appear for the admin account, and not for a second, ordinary account.
- [ ] A second account's approved suggestion sends it an inbox notice (and an email if configured).
- [ ] With a bucket: a photo loads from the bucket's public URL.
- [ ] Optional: set up [backups](operations.md#backups).

## Later deploys
Push to `main`. The build applies new migrations. To roll back, redeploy the previous build in Vercel. A migration is not
undone: write a new one. If a deploy fails after a migration ran, fix forward.

## The mobile app
It calls the API from another origin. Build it with `PUBLIC_API_BASE_URL=https://<your domain>/api`
([mobile](mobile.md)).

## If an outside service is down
| Service | What users see |
|---|---|
| Photo storage, or storage turned off | Pages load; photos show the category tile; uploads answer 503 |
| Email provider | Reviews still work; the inbox still fills; the email is lost (logged) |
| Sign-in provider | Signed-out browsing works; signing in and member actions fail |
| Database | The app is down |
| Triage model | Nothing. Triage is a batch you run by hand |

## Self-hosted (Docker)
1. Create `.env` next to `docker-compose.yml` with `POSTGRES_PASSWORD`, `AUTH_PROVIDER=clerk`, the Clerk keys,
   `ADMIN_EMAILS`, `API_PUBLIC_URL`, `API_CORS_ORIGINS`, `PUBLIC_API_BASE_URL` (the API's full URL), `PUBLIC_WEB_ORIGIN`.
2. `docker compose up -d --build`. The API container applies migrations before it serves. The web image bakes in the
   `PUBLIC_*` values, so rebuild it when they change. Photos go to the `uploads` volume (`local`) unless you set `STORAGE_PROVIDER` to `s3` or `none`.
3. Put a TLS reverse proxy in front of web (`:3000`) and the API (`:8787`). Health check: `/public/health`.
4. Continue at step 6 above.
