# Onboarding — your first hour

**Owns:** nothing; this is a guided tour. If something here is wrong, the linked doc wins — fix this page.

## 0. Prerequisites
Bun ≥ 1.3, Docker (for Postgres), Git. Optional: Xcode/Android Studio (mobile), Ollama + Laya (AI triage).

## 1. Run it (5 min)
```
bun install
bun run infra:up                # Postgres on localhost:5433
cp .env.example .env            # defaults = dev auth, local file storage
bun run db:migrate && bun run db:seed
bun run dev                     # api http://localhost:8787 · web http://localhost:5173
```
Open the web app → **Me → Sign in** with any name (dev auth), then make yourself owner:
`bun run db:grant-admin <that name>`. Reload: a **Staff** tab appears.

Try the core loop: *Explore → Add → submit* a place, then *Staff → Demo City → approve*. It is now public.

## 2. The mental model (10 min)

| Idea | One-liner | Read more |
|---|---|---|
| Members never edit the catalog | they submit **suggestions**; staff (or triage policy) apply them | [features/suggestions.md](features/suggestions.md), ADR-0003 |
| Four API tiers | `/public`, `/me`, `/staff/communities/:id`, `/admin` — auth lives on the tier, not the handler | [api.md](api.md) |
| Registries drive everything | amenities, categories, roles, suggestion types are arrays in `packages/shared/src/registries` | [features/places.md](features/places.md) |
| Core services, thin handlers | business rules in `packages/core`; API routes and batch tools both call them | [architecture.md](architecture.md) |
| Seams | auth / storage / AI / hosting are interfaces with `providers/`; vendors never leak | [authz.md](authz.md), ADR-0002/0004 |
| One web codebase, three builds | `BUILD_TARGET=vercel|node|capacitor`; no server-only page code | ADR-0005, [mobile.md](mobile.md) |

## 3. Where things live
```
packages/shared     ← start here for any data shape (zod) or list (registries)
packages/db         ← schema.prisma is the data model; repositories/ are the only Prisma callers
packages/core       ← services: what "approve a suggestion" or "delete an image" actually does
packages/authz      ← can(principal, action, scope) — the whole permission model in one file
apps/api/src        ← tiers/ (who may call) → features/<f>/*.routes.ts (what) → core
apps/web/src/lib    ← ui/ (primitives) → features/<f>/ (components) → routes/ (pages)
tools/              ← batch scripts (triage, db-doctor); reuse core, never the API
```

## 4. Make a change — three worked examples

<details><summary><b>A. Add an amenity ("Board games available")</b> — 1 file</summary>

1. Add `{ key: 'boardGames', label: 'Board games', kind: 'bool', icon: 'dice', group: 'comfort' }` to
   `packages/shared/src/registries/amenities.ts`.
2. If the icon is new, add a path in `apps/web/src/lib/ui/Icon.svelte`.
3. Done: validation, forms, place page, filters and the suggestion diff all derive from the registry.
   Run `bun run check`.
</details>

<details><summary><b>B. Add an endpoint ("staff: list a community's closed places")</b> — 2 files + docs</summary>

1. Decide the tier and action. Staff, community-scoped, reading places → `place:edit` is enough.
2. Add the route in `apps/api/src/features/places/staff.routes.ts` (it is already mounted under
   `/staff/communities/:communityId/places`; `requireCan('place:edit')` is applied on that sub-app).
3. Use `validate('query', schema)` for inputs, `param(c, 'communityId')` for the scope, return through
   `serializePlace`.
4. `bun run test` — the tier test will tell you if it is mis-mounted. Update the CRUD matrix in [api.md](api.md).
5. Web: `Data<Api[...]>` in `$lib/api/types.ts` gives you the type; call it with `unwrap(api.staff…$get())`.
</details>

<details><summary><b>C. Add a suggestion type ("ADD_EVENT")</b> — 4 places</summary>

1. `packages/shared/src/registries/suggestion-types.ts` — add the type and label.
2. `packages/shared/src/schemas/suggestion.ts` — add a union variant with its payload schema.
3. `packages/core/src/suggestions/service.ts#applyPayload` — add the `case` that applies it.
4. `apps/web/src/lib/features/suggestions` — a form for it; `SuggestionDiff` handles scalars automatically.
5. Prisma enum `SuggestionType` — add the value, `bun run db:migrate --name add-event-suggestion`.
</details>

## 5. Before you open a PR
- `bun run check` (typecheck + lint + tests) and `bun run --cwd apps/web typecheck`.
- Walk the **change map** in [README.md](README.md) and update the doc it names, in the same PR.
- New env var → `.env.example` + [runbook.md](runbook.md). New failure mode → a check in `tools/db-doctor`.
- The PR template asks for these; it is the whole review checklist.

## 6. Testing

| Kind | Where | Needs DB? | Run |
|---|---|---|---|
| Unit (pure) | `packages/*/src/**/*.test.ts`, `tools/*/src/**/*.test.ts` | no | `bun run test` |
| API structure | `apps/api/src/tiers.test.ts` | no | `bun run test` |
| Service integration | `packages/core/src/**/*.test.ts` | yes (`DATABASE_URL`, skipped otherwise) | `bun run test` with infra up |
| Browser smoke | `apps/web/e2e/core-loop.spec.ts` (Playwright, Chromium) | yes + both servers (started for you) | `bun run e2e` (once: `bunx playwright install chromium` in `apps/web`) |

Integration tests create their own rows with a unique prefix and delete them in `afterAll`; copy
`packages/core/src/suggestions/service.test.ts` as the template.
