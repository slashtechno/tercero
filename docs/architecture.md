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
  T --> AI[DecisionProvider<br/>laya-serve / Jev]
  T --> LLM[LanguageProvider<br/>Ollama gemma4]
```

The diagram above is the runtime view. This is the code view:

```
packages/shared   zod schemas and registries         start here for any data shape
packages/db       schema.prisma and repositories     the only place Prisma is called
packages/core     services: what "approve" or "delete image" does
packages/authz    can(principal, action): the whole permission model
packages/auth, storage, notify, decisions   seams with providers/
apps/api          Hono routes in four tiers: /public, /me, /staff, /admin
apps/web          SvelteKit app (lib/ui, lib/features, routes)
tools/            triage, db-doctor, docs-gen
```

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
