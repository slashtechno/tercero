# Architecture

How the code is organised and why. Read this to find where something lives. For the product, start with
[places](places.md), [suggestions-and-review](suggestions-and-review.md), [roles-and-auth](roles-and-auth.md),
[email](email.md) and [photos](photos.md).

## Shape

```mermaid
flowchart LR
  subgraph clients
    W[SvelteKit web<br/>SSR public pages]
    M[Capacitor app<br/>static SPA build]
  end
  W -- Hono RPC (typed fetch) --> A[Hono API<br/>Bun or Node]
  M -- Hono RPC --> A
  A --> C[packages/core<br/>domain services]
  C --> D[(Postgres via Prisma)]
  C --> S[StorageProvider<br/>local / S3]
  A --> AU[AuthProvider<br/>dev / Clerk]
  T[tools/triage<br/>batch, dev machine] --> C
  T --> AI[DecisionProvider<br/>Ollama / Laya / Jev]
```

The diagram above is the runtime view. This table is the code view. It comes from each package's `description`.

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
| `packages/decisions` | Decision-model seam for AI triage (System One protocol: Ollama, Laya, Jev). |
| `packages/notify` | Email seam: log and Resend providers. |
| `packages/shared` | Zod schemas, registries (amenities, categories, roles) and pure helpers such as hours. |
| `packages/storage` | Photo storage seam: local disk and S3-compatible providers. |
| `tools/db-doctor` | Consistency report for the database, with safe repairs. |
| `tools/docs-gen` | Writes the parts of the docs that code declares and checks doc paths. |
| `tools/triage` | Batch AI triage: rules, decision model, policy, auto-apply. |
<!-- /gen -->

Business rules live in `packages/core`. API routes and batch tools only call it.

The tree cannot show two rules. First, `packages/shared` has no I/O imports. Second, the seams (`auth`, `storage`, `notify`, `decisions`) import vendor SDKs only in `providers/`, and `factory.ts` selects one SDK from config. <a id="seams"></a>

## Request flow (API)
`logger → cors → secureHeaders → bodyLimit → attachContext (ctx + principal) → tier router (requireAuth / requireRole) →
validate(zod) → handler → core service → repo`. One map in `apps/api/src/http/errors.ts` turns every error into
`{ error: { code, message, details? } }`. In production the API refuses to start on localhost URLs or dev auth
(`apps/api/src/env.ts`, `packages/auth/src/factory.ts`).

## Build targets (web)

| `BUILD_TARGET` | Adapter | SSR | Used for |
|---|---|---|---|
| `vercel` (default) | adapter-vercel | public pages yes; `/me` `/staff` `/admin` no | Vercel Hobby (the `web` service) |
| `node` | adapter-node | same | Docker / Coolify / VPS (`apps/web/Dockerfile`) |
| `capacitor` | adapter-static, `fallback: index.html` | none (`ssr=false` globally) | iOS/Android shell |

Authed areas render on the client in every target. Thus the SSR path needs no user token, and the three targets
share every route file. Rule: do not use `+page.server.ts` or form actions. All web packages are `devDependencies`,
so adapter-node bundles them and `build/` runs without `node_modules`; the Docker image relies on this.

Web rules: one global toast shows errors to the user, including unhandled rejections. An error toast stays until the
user dismisses it. Only `apps/web/src/lib/auth/providers/` imports `svelte-clerk`. The service worker keeps one cache version for each
deploy. A page that is not cached shows an inline offline page.

## Deployment shapes

| Shape | Web | API | DB | Files | Cost |
|---|---|---|---|---|---|
| Free tier | Vercel Services (one project, `/api` for the API) | Vercel Functions (Node) | Neon (pooled URL) | any S3-compatible bucket (`s3`) | $0 |
| Self-hosted (later) | `apps/web/Dockerfile` | `apps/api/Dockerfile` (migrates on start) | Postgres container | volume (`local`) or an S3 bucket (`s3`) | VPS |

`docker-compose.yml` holds the self-hosted stack. `docker-compose.dev.yml` holds local infrastructure only. Steps: [deploying](deploying.md).

## Glossary
Each term names one thing.

| Term | Meaning |
|---|---|
| community | A city or region with a map centre, radius and time zone. Places belong to one. It has no permissions. |
| place | One third place (café, library, park, trail). Has a category, amenities, hours, photos and a status. |
| amenity | One detail field on a place (Wi-Fi, restrooms, parking). Defined once in `registries/amenity-defs.ts`. |
| registry | A typed list in `packages/shared/src/registries` that other code derives from (amenities, categories, roles, notification kinds). |
| suggestion | A member's proposed change: a new place, an update, or a closed report. Applied only when a moderator approves. |
| review | A moderator's decision on a suggestion or a photo. |
| triage | The optional batch that recommends a review decision. See [ai-triage](ai-triage.md). |
| check-in | A member's "still accurate" confirmation of a place. Refreshes `verifiedAt`. |
| merge | Staff move a duplicate place into another. The duplicate is archived and final. |
| principal | The signed-in caller on one request: `{ userId, role }`. |
| tier | One of the four route prefixes: `/public`, `/me`, `/staff`, `/admin`. |
| seam | A typed interface with swappable `providers/` (auth, storage, notify, decisions, map). |
| provider | One implementation behind a seam, for example `s3` for storage. |

