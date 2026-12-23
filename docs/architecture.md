# Architecture

Where things live and how a request moves through the code. Product behaviour is in [places](places.md),
[suggestions-and-review](suggestions-and-review.md), [roles-and-auth](roles-and-auth.md), [ai-app](ai-app.md),
[email](email.md) and [photos](photos.md). Terms are at the end of this page.

## Runtime view

```mermaid
flowchart LR
  subgraph clients
    W[SvelteKit web<br/>SSR public pages]
    M[Capacitor app<br/>static SPA build]
    I[AI app of a moderator]
  end
  W -- Hono RPC (typed fetch) --> A[Hono API<br/>Bun or Node]
  M -- Hono RPC --> A
  I -- MCP (/staff/mcp) --> A
  A --> C[packages/core<br/>domain services]
  C --> D[(Postgres via Prisma)]
  C --> S[StorageProvider<br/>none / local / S3]
  C --> N[EmailProvider<br/>log / Resend]
  A --> AU[AuthProvider<br/>dev / Clerk]
```

## Code view
<!-- gen:modules -->
| Directory | What it is |
|---|---|
| `apps/api` | Hono HTTP API in four tiers (/public, /me, /staff, /admin). Routes only call packages/core. |
| `apps/web` | SvelteKit app: Vercel, Docker (Node) and Capacitor builds share every route. |
| `packages/auth` | Sign-in seam: verifies a request and returns the vendor identity (dev, Clerk). |
| `packages/authz` | The whole permission model: role checks used by the API and the web. |
| `packages/config` | Environment variable spec and the readVar/requireVar readers. |
| `packages/core` | Business rules: what approve, merge, upload and delete do. Called by the API and tools. |
| `packages/db` | schema.prisma, migrations, seed and the repositories. The only place Prisma is called. |
| `packages/notify` | Email seam: log and Resend providers. |
| `packages/shared` | Zod schemas, registries (facts, categories, roles) and pure helpers such as hours. |
| `packages/storage` | Photo storage seam: local disk and S3-compatible providers. |
| `tools/db-doctor` | Consistency report for the database, with safe repairs. |
| `tools/docs-gen` | Writes the parts of the docs that code declares and checks doc paths. |
<!-- /gen -->

## Rules the structure follows
- **Business rules live in `packages/core`.** API handlers and batch tools call it. Handlers validate input, call one
  core function and shape the response.
- **Only `packages/db` calls Prisma.** Core uses repositories.
- **`packages/shared` does no I/O.** It holds schemas, registries and pure helpers, so the web and the API both import it.
- **Seams hold vendors.** `auth`, `storage` and `notify` each have `providers/` (one file per vendor) and a
  `factory.ts` that picks one from config. Vendor SDKs are imported only inside `providers/`. The map on the web
  (`lib/map`) and web sign-in (`lib/auth/providers`) follow the same shape. <a id="seams"></a>
- **The API has four prefixes and no others.** See [roles-and-auth](roles-and-auth.md#how-access-is-enforced).

## Request flow (API)
`logger → cors → secureHeaders → bodyLimit → verifyToken → limits → attachContext (ctx + principal) → tier router (requireAuth / requireRole) →
validate(zod) → handler → core service → repo`.

Errors: core throws `DomainError`. One map in `apps/api/src/http/errors.ts` turns every error into
`{ error: { code, message, details? } }` with the right status. In production the API refuses to start with localhost
URLs or dev auth (`apps/api/src/env.ts`, `packages/auth/src/factory.ts`).

## Web app
One SvelteKit codebase builds three ways. Pick with `BUILD_TARGET`:

| `BUILD_TARGET` | Adapter | Server rendering | Used for |
|---|---|---|---|
| `vercel` (default) | adapter-vercel | public pages; not `/me`, `/staff`, `/admin` | the `web` service on Vercel |
| `node` | adapter-node | same | Docker or a VPS (`apps/web/Dockerfile`) |
| `capacitor` | adapter-static, `fallback: index.html` | none | the iOS and Android shell |

How it behaves:
- **Data flow:** a SvelteKit `load` calls the API through the Hono RPC client (`createApi`, `unwrap`). Never add
  `+page.server.ts` or form actions: the Capacitor build has no server.
- **Signed-in areas** (`/me`, `/staff`, `/admin`, sign-in) set `ssr = false` and render in the browser. Server rendering
  never needs a user token.
- **Errors:** one global toast shows errors, including unhandled rejections. An error toast stays until dismissed.
- **Offline:** a service worker (started by `lib/platform/offline.ts`; a browser may refuse it) caches the app shell per deploy, and viewed public API responses are kept in
  `localStorage` (`lib/api/offline-cache.ts`). A page that is not cached shows an inline offline page.
- **New releases:** an open tab checks for a newer release every few minutes and when it comes back into view. Its next
  page change is then a full page load, so nobody keeps running old screens against a newer API.
- **Dependencies:** all web packages are `devDependencies`, so adapter-node bundles them and the Docker image runs
  without `node_modules`. Keep it that way.
- **Security headers** for pages are set in `apps/web/src/hooks.server.ts`. On Vercel the same file sends `/api` calls
  made during server rendering over the network.

## Deployment shapes

| Shape | Web | API | DB | Files | Cost |
|---|---|---|---|---|---|
| Free tier | Vercel Services (one project, `/api` for the API) | Vercel Functions (Node) | Neon (pooled URL) | any S3-compatible bucket (`s3`) | $0 |
| Self-hosted | `apps/web/Dockerfile` | `apps/api/Dockerfile` (migrates on start) | Postgres container | volume (`local`) or an S3 bucket (`s3`) | VPS |

`docker-compose.yml` holds the self-hosted stack. `docker-compose.dev.yml` holds local infrastructure only. Steps: [deploying](deploying.md).

## Glossary
Each term names one thing.

| Term | Meaning |
|---|---|
| city | `Community` in the code, `community` in the API. A city or region with a map centre, radius and time zone. Places belong to one. It has no permissions. |
| place | One third place (café, library, park, trail): somewhere people spend time that is not home or work. On screen, "third place" says what the app is about, and "place" is one of them. Has a category, facts, hours, photos and a status. |
| fact | One statement about a place that is true, false or unknown (Wi-Fi, street parking). Defined once in `registries/fact-defs.ts`. |
| registry | A typed list in `packages/shared/src/registries` that other code derives from (facts, categories, roles, notification kinds). |
| suggestion | A proposed change, from a member, a moderator who wants a second look, or an AI app: a new place, an update, or a closed report. Applied only when a moderator approves. |
| review | A moderator's decision on a suggestion or a photo. |
| check | Something a reviewer should know before deciding. See [suggestions-and-review](suggestions-and-review.md#before-you-decide). |
| check-in | A member's "still accurate" confirmation of a place. Refreshes `verifiedAt`. |
| merge | Staff move a duplicate place into another. The duplicate is removed and final. |
| principal | The signed-in caller on one request: `{ userId, role }`. |
| tier | One of the four route prefixes: `/public`, `/me`, `/staff`, `/admin`. |
| seam | A typed interface with swappable `providers/` (auth, storage, notify, map). |
| provider | One implementation behind a seam, for example `s3` for storage. |
