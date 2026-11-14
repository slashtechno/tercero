# Configuration

Every setting is an environment variable. For local work, copy `.env.example` to `.env` at the repo root. On Vercel or
Docker, set the same names in the platform.

- `.env.example` and the table below are generated from `packages/config/src/spec.ts`. To add or change a variable, edit
  the spec and run `bun run docs:generate`. `bun run check` fails when they differ.
- Code reads values with `readVar` / `requireVar` from `@tercero/config`, never `process.env`.
- `PUBLIC_*` variables are baked into the web build. After you change one, rebuild the web app.
- Never put `NODE_ENV` in `.env`. Vercel and Docker set it to `production`.

## Variables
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
| `API_CORS_ORIGINS` | no | `http://localhost:5173` | api | Comma-separated browser origins allowed to call the API. Capacitor origins are always allowed. Set automatically on Vercel (the same origin as the site). |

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
| `STORAGE_PROVIDER` | no | — | api, tools | Where photos go. Unset or `none`: photos are off and the app still runs. `local`: disk, served by the API (local dev and Docker only). `s3`: any S3-compatible bucket (Garage, R2, B2, MinIO, AWS); use this on Vercel. |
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
| `PUBLIC_API_BASE_URL` | no | `http://localhost:8787` | web | API base URL the browser and the Capacitor app call. Set automatically on Vercel (`/api`, same origin). For Docker or the mobile build: the full URL, e.g. `https://example.com/api` or `https://api.example.com`. |
| `PUBLIC_WEB_ORIGIN` | no | `http://localhost:5173` | web, api | Public origin of the website. Set automatically on Vercel (the production domain, or the deployment URL on previews). Used for share links (the native app has no web origin of its own) and by the API for links in emails, so set it on both. |
| `PUBLIC_AUTH_PROVIDER` | no | `dev` | web | `dev` or `clerk`; must match the API. |
| `PUBLIC_CLERK_PUBLISHABLE_KEY` | when PUBLIC_AUTH_PROVIDER=clerk | — | web | Clerk publishable key for the browser SDK. |
| `PUBLIC_MAP_TILE_URL` | no | — | web, web-build | Map tile URL template, for example `https://tiles.example.com/{z}/{x}/{y}.png`. Unset uses the public OpenStreetMap server, which is for light use only. Set a tile service before real traffic. |
| `PUBLIC_MAP_ATTRIBUTION` | no | — | web, web-build | HTML credit line for the tile service. Required by most services. Pair it with `PUBLIC_MAP_TILE_URL`. |
| `PUBLIC_GEOCODER_URL` | no | — | web, web-build | Address-search service (Nominatim API) behind the community and place location pickers. Unset uses the public OpenStreetMap server, which allows about one request per second. Set your own before real traffic. |
| `PUBLIC_BUILD_TARGET` | no | `vercel` | web, web-build | Runtime hint matching `BUILD_TARGET`; `capacitor` turns SSR off. |
| `BUILD_TARGET` | no | `vercel` | web-build | Adapter: `vercel`, `node` (Docker) or `capacitor` (static SPA for the native app). |

### AI triage

| Variable | Required | Default | Used by | Description |
|---|---|---|---|---|
| `DECISIONS_BASE_URL` | no | — | tools | Base URL of a System One decision server. Ollama 0.40.9+ works (`http://localhost:11434` after `ollama pull d3`); so do Laya and Jev (`https://api.typesafe.ai`). Unset = triage uses its rules only. |
| `DECISIONS_API_KEY` | no | — (secret) | tools | Bearer token, if the decision server wants one (Jev does). Empty for a local Ollama. |
| `DECISIONS_MODEL` | no | — | tools | Model name sent with each request (for Ollama, a decision model such as `d3`). Empty = the server default. |
<!-- /gen -->


## Production checks
In production the API refuses to start with `AUTH_PROVIDER=dev`, or with the localhost defaults of `PUBLIC_WEB_ORIGIN`,
`API_CORS_ORIGINS`, `API_PUBLIC_URL` (local storage) and `EMAIL_FROM` (Resend). The error names the variables.
