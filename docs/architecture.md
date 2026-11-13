# Architecture

Code: repo layout, `apps/*`, `packages/*`, `Dockerfile`s, `BUILD_TARGET`.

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

Where each layer lives is the tree in the README. It cannot show two rules. First, `packages/shared` has no I/O imports. Second, the seams (`auth`, `storage`, `notify`, `decisions`) import vendor SDKs only in `providers/`, and `factory.ts` selects one SDK from config. <a id="seams"></a>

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

`docker-compose.yml` holds the self-hosted stack. `docker-compose.dev.yml` holds local infrastructure only. Steps: [operations](operations.md#deploy).

## Extending the app
Each recipe lists every file you touch. If a recipe needs more files than it lists, the seam is wrong; fix the seam.

**Add or change a detail field (amenity).** Edit `packages/shared/src/registries/amenity-defs.ts`. Validation, forms,
the place page, filters, and the suggestion diff all derive from it. Options on an entry:
- `requires`: a parent field. The field shows only while the parent has a value.
- `visibility: 'members'`: the API sends it only to signed-in members.
- `quick`: a one-tap filter chip for a yes/no field.

A new icon goes in `packages/shared/src/registries/icons.ts`. A new category goes there too, in `registries/categories.ts`.

**Add an endpoint.** Pick the tier (`/public`, `/me`, `/staff`, `/admin`) and add the route to
`apps/api/src/features/<feature>/<tier>.routes.ts`. The tier applies auth where it is mounted, so a handler never
checks the role. Put the business rule in `packages/core`, and call it from the handler. Use `validate(...)` for
inputs. Add the row to the CRUD matrix in [api](api.md). On web, add a `Data<Api[...]>` type to
`apps/web/src/lib/api/types.ts` and call the endpoint with `unwrap()`.

**Add a suggestion type.** Edit `registries/suggestion-types.ts` and add the variant to `schemas/suggestion.ts`. Add
the `case` to `applyPayload` in `packages/core/src/suggestions/service.ts`. Copy
`routes/c/[community]/suggest/+page.svelte` for the form. Add the Prisma enum value and run `bun run db:migrate --name …`.

**Add a vendor (storage, auth, email, map, AI).** Write one file in the seam's `providers/` folder. Add one `case` to
the seam's factory. Add its variables to `packages/config/src/spec.ts`. Callers do not change.

## Before you commit
Run `bun run check` (generated docs, typecheck including the web app, lint, tests). If you changed the suggest or
review flow, or the web shell, also run `bun run e2e`. CI runs `check` and the node build.

| You changed | Also update |
|---|---|
| `schema.prisma` | a migration; the ERD and deletion table in [data-model](data-model.md) |
| an API route | the CRUD matrix in [api](api.md) (`bun run api:routes` lists the routes) |
| `registries/roles.ts` | run `bun run docs:generate` |
| an env var | `packages/config/src/spec.ts`, then `bun run docs:generate` |
| a provider | [operations](operations.md) and [decisions](decisions.md) |
| triage thresholds or questions | [ai-triage](ai-triage.md) |
| `amenity-defs.ts` or another registry | nothing (derived) |
