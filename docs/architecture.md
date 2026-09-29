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

Where each layer lives is the tree in the README. Two rules the tree cannot show: `packages/shared` has no I/O
imports, and the seams (`auth`, `storage`, `decisions`) import vendor SDKs only inside `providers/` and pick one in
`factory.ts` from config. <a id="seams"></a>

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
