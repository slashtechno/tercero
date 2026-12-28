# Deploying

From nothing to a live site on the free tier. About an hour, most of it account setup. Nothing here needs manual SQL:
the build applies migrations. For Docker, see the end. Every setting is in
[configuration](configuration.md).

The web app and the API are two Vercel Services in one project, on one domain. Vercel calls Services a beta. If it fails,
[decision 0024](decisions.md#0024) lists the two-project fallback.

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
   a development banner and a limit of 100 users. You can [move to production](#move-clerk-to-production) later.
   After the first deploy you can add the webhook from [Clerk settings](roles-and-auth.md#clerk-settings), so an account that
   someone deletes in Clerk is deleted here at once. Without it, *Admin → Maintenance* finds those accounts.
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

Set every row marked **yes**, and every row marked *when* whose condition you meet, in the table in
[configuration](configuration.md#variables). For a first deploy that means:

- the two Neon strings (`DATABASE_URL`, `DATABASE_URL_UNPOOLED`);
- `AUTH_PROVIDER=clerk` and the three Clerk keys (the two publishable keys hold the same value; `PUBLIC_AUTH_PROVIDER` follows `AUTH_PROVIDER`);
- `ADMIN_EMAILS`: your email. That account becomes admin on first sign-in;
- `STORAGE_PROVIDER=s3` and the six `S3_*` values, or leave storage unset to run without photos;
- `PUBLIC_MAP_TILE_URL`, `PUBLIC_MAP_ATTRIBUTION` and `PUBLIC_GEOCODER_URL`, before real traffic (the public OpenStreetMap servers allow light use only);
- `PUBLIC_ANALYTICS_PROVIDER=vercel` to count visits (optional, see [operations](operations.md#visits));
- for email only: `EMAIL_PROVIDER=resend`, `RESEND_API_KEY` and `EMAIL_FROM` on your verified domain.

If you set `PUBLIC_WEB_ORIGIN` or `API_CORS_ORIGINS` yourself, use the origin without a trailing slash. The checks that
stop a bad production start or build are listed in [configuration](configuration.md#production-checks).

## 5. Deploy
Trigger a production deploy (push to `main`, or *Redeploy*). The API build runs `scripts/migrate-on-deploy.sh`: it
applies migrations. Preview deploys skip that step. Read the build log for
`migrate-on-deploy` to confirm it ran.

## 6. First run
1. Open the site, then sign up and sign in with the address in `ADMIN_EMAILS`. The **Staff** and **Admin** tabs appear.
2. *Admin → Cities*: add your first city (name, map centre, radius, time zone).
3. *Add a place* on the city page. *Publish place* puts it on the map at once.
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

## Move Clerk to production
For a site that runs on a Clerk *development* instance (`pk_test_` keys). Clerk's own
[guide](https://clerk.com/docs/guides/development/deployment/production) has the current screens. Clerk gives everyone a new id, and people
[get their account back](roles-and-auth.md#how-sign-in-works) when they sign in again with the same email, so there are no users to export.

1. In *Admin → People*, check that every active account has a current email and that no two share one. If not, those people
   start as new members instead of getting their account back.
2. In the Clerk dashboard, turn off what your plan does not include in production. On the free plan that is passkeys and two-step sign-in.
3. Open the *Development* menu at the top, choose *Create production instance*, and clone the development settings. Enter the
   site's own domain. If the site is on a subdomain and Clerk asks, choose *Secondary*, so the main domain is left alone.
4. Add the DNS records from Clerk's *Domains* page. In Cloudflare, set them to *DNS only*, or the check fails. When Clerk has
   verified them, press *Deploy certificates* on the dashboard's home page.
5. Compare the new instance with [Clerk settings](roles-and-auth.md#clerk-settings). Clerk does not copy social logins, integrations
   or paths. For [AI apps](ai-app.md), check the address under *MCP servers*, *Publish CIMD support*, and any OAuth application.
   Add the webhook again: it has a new signing secret.
6. In Vercel, for **Production** only, set `CLERK_SECRET_KEY`, `CLERK_PUBLISHABLE_KEY` and `PUBLIC_CLERK_PUBLISHABLE_KEY` to the
   new keys and `CLERK_WEBHOOK_SIGNING_SECRET` to the new secret, then redeploy. Use one Clerk instance per database: two would keep taking accounts from each other.
7. Sign up with the email your account already has. Check your role and saved places before anyone else signs in. AI apps must
   connect again.

Do not delete the accounts that *Admin → Maintenance* lists afterwards: they are people who have not come back yet. To undo the
move, put the old keys and secret back and redeploy.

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

## Self-hosted (Docker)
1. Create `.env` next to `docker-compose.yml` with `POSTGRES_PASSWORD`, `AUTH_PROVIDER=clerk`, the Clerk keys,
   `ADMIN_EMAILS`, `API_PUBLIC_URL`, `API_CORS_ORIGINS`, `PUBLIC_API_BASE_URL` (the API's full URL), `PUBLIC_WEB_ORIGIN`.
2. `docker compose up -d --build`. The API container applies migrations before it serves. The web image bakes in the
   `PUBLIC_*` values, so rebuild it when they change. Photos go to the `uploads` volume (`local`) unless you set `STORAGE_PROVIDER` to `s3` or `none`.
3. Put a TLS reverse proxy in front of web (`:3000`) and the API (`:8787`). Health check: `/public/health`.
4. Continue at step 6 above.
