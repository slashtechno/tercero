# Tercero

Community-curated catalog of **third spaces** (cafés, libraries, parks, community centers). Members suggest
places and edits; community staff approve; optional local-AI triage cuts the review load.

This README is the entry point. Everything else is in `docs/` and is listed at the bottom.

## Run it
```
bun install
bun run infra:up                 # Postgres in Docker on localhost:5433
cp .env.example .env             # defaults: dev auth (any name, localhost only), files on disk
bun run db:migrate && bun run db:seed
bun run dev                      # api :8787 · web :5173
```
Sign in (Me tab) with any name, then `bun run db:grant-admin <name>` and reload: a **Staff** tab appears.
Core loop to try: *Explore → Add* a place, then *Staff → Demo City → Approve*.

## How it fits together

| Idea | One-liner | More |
|---|---|---|
| Members never edit the catalog | they submit **suggestions**; staff (or triage policy) apply them | [features](docs/features.md#suggestions) |
| Four API tiers | `/public`, `/me`, `/staff/communities/:id`, `/admin`; auth is on the tier, never in a handler | [api](docs/api.md) |
| Registries drive everything | amenities, categories, roles, suggestion types are arrays in `packages/shared/src/registries` | [features](docs/features.md#places) |
| Core services, thin handlers | rules live in `packages/core`; API routes and batch tools both call them | [architecture](docs/architecture.md) |
| Seams, not vendors | auth / storage / AI / hosting are interfaces with `providers/`; swap by env var | [architecture](docs/architecture.md#seams) |
| One web codebase, three builds | `BUILD_TARGET=vercel\|node\|capacitor`; no server-only page code | [operations](docs/operations.md#mobile) |

```
packages/shared   zod schemas + registries          (start here for any data shape)
packages/db       schema.prisma + repositories/     (only place Prisma is called)
packages/core     services: what "approve" or "delete image" actually does
packages/authz    can(principal, action, scope)     (whole permission model, one file)
packages/auth | storage | notify | decisions   seams with providers/
apps/api/src      tiers/ → features/<f>/*.routes.ts → core
apps/web/src/lib  ui/ → features/<f>/ → routes/
tools/            triage, db-doctor (batch; reuse core), docs-gen
```

## Making a change

<details><summary>Add an amenity — 1 file</summary>

Add an entry to `packages/shared/src/registries/amenities.ts`. Validation, forms, place page, filters and the
suggestion diff derive from it. New icon → a path in `apps/web/src/lib/ui/Icon.svelte`.
</details>

<details><summary>Add an endpoint — 1 route file + the CRUD table</summary>

Pick the tier and action, add the route to the matching `apps/api/src/features/<f>/<tier>.routes.ts`
(the tier's auth is already applied where it is mounted). Inputs via `validate(...)`, scope via
`param(c, 'communityId')`, and **check any id you accept belongs to that community**. Add the row to the
CRUD matrix in [docs/api.md](docs/api.md). Web side: `Data<Api[...]>` in `$lib/api/types.ts`, call with `unwrap()`.
</details>

<details><summary>Add a suggestion type — registry, schema, apply case, form, enum</summary>

`registries/suggestion-types.ts` → variant in `schemas/suggestion.ts` → `case` in
`packages/core/src/suggestions/service.ts#applyPayload` → a form page (copy `routes/c/[community]/suggest/+page.svelte`) →
Prisma enum + `bun run db:migrate --name …`.
</details>

## Before you commit
`bun run check` (generated docs + typecheck incl. web + lint + tests). Touched the suggest/review flow or the shell? `bun run e2e`.
Then the change map:

| Changed | Update |
|---|---|
| `schema.prisma` | migration; ERD/deletion table in [data-model](docs/data-model.md) |
| API route | CRUD matrix in [api](docs/api.md) (route list itself is `bun run api:routes`) |
| roles (`registries/roles.ts`) | `bun run docs:generate` (roles table in api.md) |
| env var | `packages/config/src/spec.ts`, then `bun run docs:generate` |
| a provider (auth/storage/AI) | [operations](docs/operations.md) + [decisions](docs/decisions.md) |
| triage thresholds/questions | [ai-triage](docs/ai-triage.md) |
| a registry | nothing (derived) |

## Scripts
<!-- gen:scripts -->
`dev` · `dev:api` · `dev:web` · `build` · `check` · `typecheck` · `lint` · `format` · `test` · `db:generate` · `db:migrate` · `db:deploy` · `db:studio` · `db:seed` · `db:doctor` · `triage` · `api:routes` · `mobile:build` · `mobile:sync` · `infra:up` · `infra:down` · `db:grant-admin` · `db:export-labels` · `e2e` · `docs:generate` · `docs:check` · `mobile:prepare` · `mobile:web-icons` · `db:bootstrap`

Run `bun run <name>`; each is one line in the root `package.json`.
<!-- /gen -->

## Docs
| | |
|---|---|
| [architecture](docs/architecture.md) | layers, request flow, seams, build targets, deploy shapes |
| [data-model](docs/data-model.md) | ERD, deletion rules, schema choices (the schema file is the truth) |
| [api](docs/api.md) | tiers, CRUD matrix, conventions, auth providers, roles & permissions |
| [features](docs/features.md) | places, suggestions, images, communities, favorites — one section each |
| [ai-triage](docs/ai-triage.md) | pipeline, policy, providers, how to run |
| [operations](docs/operations.md) | env vars, deploy (Vercel or Docker), mobile build, routine ops, rename, swap auth |
| [decisions](docs/decisions.md) | why it is like this (short ADR log) |
| `docs/dumps/` | session snapshots; never authoritative |

Docs describe shape and rationale and point at code. Anything code already declares (env vars, permissions, scripts)
is generated into the docs by `bun run docs:generate`; `bun run check` fails if it drifts.
