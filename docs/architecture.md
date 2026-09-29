# Architecture

Code: repo layout, `apps/*`, `packages/*`, `Dockerfile`s, `BUILD_TARGET`.

## Shape

```mermaid
flowchart LR
  subgraph clients
    W[SvelteKit web<br/>SSR public pages]
    M[Capacitor app<br/>static SPA build]
  end
  W -- Hono RPC (typed fetch) --> A[Hono API<br/>Bun]
  M -- Hono RPC --> A
  A --> C[packages/core<br/>domain services]
  C --> D[(Postgres via Prisma)]
  C --> S[StorageProvider<br/>local / S3 / Vercel Blob]
  A --> AU[AuthProvider<br/>dev / Clerk]
  T[tools/triage<br/>batch, dev machine] --> C
  T --> AI[DecisionProvider<br/>laya-serve / Jev]
  T --> LLM[LanguageProvider<br/>Ollama gemma4]
```

| Layer | Package | Rule |
|---|---|---|
| Pure shared code | `packages/shared` | zod schemas, registries, helpers. No I/O imports. |
| Persistence | `packages/db` | Prisma schema + thin repositories (`xRepo(db)`); no business rules |
| Domain | `packages/core` | services (apply suggestion, delete image + object…). API **and** tools call these |
| Policy | `packages/authz` | pure `can()`; used by API handlers and web UI |
| Seams <a id="seams"></a> | `packages/auth`, `packages/storage`, `packages/decisions` | interface + `providers/*` + `factory.ts` selecting by config. Vendor SDKs are imported only inside `providers/` |
| API | `apps/api` | four tier routers → feature route files → core. `src/index.ts` = Vercel entry (default export), `src/serve.ts` = Bun/Docker entry |
| Web | `apps/web` | `$lib/ui` primitives (design tokens in `app.css`) → `$lib/features/*` → `routes/`. Authed routes (`/me`, `/staff`, `/admin`, `/sign-in`, `/sign-up`) are `ssr=false` |
| Batch | `tools/*` | scripts run on a dev machine or cron; reuse core |

## Request flow (API)
`cors → attachContext (ctx + principal) → tier router (requireAuth / requireGlobalAdmin) → requireCan(action) → validate(zod) → handler → core service → repo`.
Errors of any kind are mapped once in `apps/api/src/http/errors.ts` to `{ error: { code, message, details? } }`.

## Build targets (web)

| `BUILD_TARGET` | Adapter | SSR | Used for |
|---|---|---|---|
| `vercel` (default) | adapter-vercel | public pages yes; `/me` `/staff` `/admin` no | Vercel Hobby |
| `node` | adapter-node | same | Docker / Coolify / VPS (`apps/web/Dockerfile`) |
| `capacitor` | adapter-static, `fallback: index.html` | none (`ssr=false` globally) | iOS/Android shell |

Because authed areas are client-rendered everywhere, the SSR path never needs a user token and the three
targets share every route file. Rule: no `+page.server.ts` / form actions.

## Deployment shapes

| Shape | Web | API | DB | Files | Cost |
|---|---|---|---|---|---|
| Free tier (now) | Vercel | Vercel Functions (Bun) | Neon | Cloudflare R2 (`s3`) or Vercel Blob | $0 |
| Self-hosted (later) | `apps/web/Dockerfile` | `apps/api/Dockerfile` | Postgres container | MinIO (`s3`) or volume (`local`) | VPS |

`docker-compose.yml` is the self-hosted stack; `docker-compose.dev.yml` is local infra only. Steps: [operations](operations.md#deploy).
