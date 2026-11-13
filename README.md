# Tercero

Community-curated catalog of **third spaces** (cafés, libraries, parks, community centers). Members suggest places
and edits. Staff approve the edits. Optional local-AI triage cuts the review load.

This README is the entry point. `docs/` holds the other topics.

## Run it
```
bun install
bun run infra:up                 # Postgres in Docker on localhost:5433
cp .env.example .env             # defaults: dev auth (any name, localhost only), files on disk
bun run db:migrate && bun run db:seed
bun run dev                      # api :8787 · web :5173
```
Use the Me tab to sign in with any name. For local development only, run `bun run db:grant-admin <name>` and
reload the page. A **Staff** tab appears.

In production, set `ADMIN_EMAILS` to the owner's email. The first sign-in with that verified email becomes admin.

Try the core loop: *Explore → Add* a place, then *Staff → Demo City → Approve*.

## Goals
- People must prefer this app to a map search.
- A hobbyist developer must maintain the app without AI.
- Run cost is $0: Vercel free, Neon free, R2 photos, GitHub Actions backups to any S3 bucket.

## How it fits together

| Idea | One-liner | More |
|---|---|---|
| Members never edit the catalog | Members submit **suggestions**. Staff or the triage policy apply them. | [features](docs/features.md#suggestions) |
| Four API tiers | `/public`, `/me`, `/staff/communities/:id`, `/admin`. Auth is on the tier, not in a handler. | [api](docs/api.md) |
| Registries drive everything | Amenities, categories, roles, and suggestion types are arrays in `packages/shared/src/registries`. | [features](docs/features.md#places) |
| Core services, thin handlers | Rules live in `packages/core`. Routes and batch tools call them. | [architecture](docs/architecture.md) |
| Seams, not vendors | Auth, storage, AI, and hosting are interfaces in `providers/`. Change the provider with an env var. | [architecture](docs/architecture.md#seams) |
| One web codebase, three builds | `BUILD_TARGET=vercel\|node\|capacitor`. No server-only page code. | [operations](docs/operations.md#mobile) |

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

Add an entry to `packages/shared/src/registries/amenity-defs.ts`. Validation, forms, the place page, filters, and
the suggestion diff derive from it. A new icon needs a path in `apps/web/src/lib/ui/Icon.svelte`.
</details>

<details><summary>Add or change a detail field (amenity)</summary>

Edit `packages/shared/src/registries/amenity-defs.ts`. The options are:
- `requires`: a child field. Show it only when the parent field is set.
- `visibility: 'members'`: send it only to signed-in members.
- `quick`: a one-tap filter chip for a yes/no field.
</details>

<details><summary>Add an endpoint — 1 route file + the CRUD table</summary>

Pick the tier and the action. Add the route to `apps/api/src/features/<f>/<tier>.routes.ts`. The tier applies auth
where it is mounted. Use `validate(...)` for inputs and `param(c, 'communityId')` for the scope. **Check that each
id you accept belongs to that community.** Add the row to the CRUD matrix in [docs/api.md](docs/api.md). On web, add
`Data<Api[...]>` to `$lib/api/types.ts` and call it with `unwrap()`.
</details>

<details><summary>Add a suggestion type — registry, schema, apply case, form, enum</summary>

Edit `registries/suggestion-types.ts`, then add the variant to `schemas/suggestion.ts`. Add the `case` to
`packages/core/src/suggestions/service.ts#applyPayload`. Copy `routes/c/[community]/suggest/+page.svelte` for the
form page. Add the Prisma enum, then run `bun run db:migrate --name …`.
</details>

## Before you commit
Run `bun run check`: generated docs, typecheck with web, lint, tests. Touched the suggest/review flow or the shell?
Also run `bun run e2e`. Then use the change map:

| Changed | Update |
|---|---|
| `schema.prisma` | migration; ERD/deletion table in [data-model](docs/data-model.md) |
| API route | CRUD matrix in [api](docs/api.md) (route list is `bun run api:routes`) |
| roles (`registries/roles.ts`) | `bun run docs:generate` (roles table in api.md) |
| env var | `packages/config/src/spec.ts`, then `bun run docs:generate` |
| a provider (auth/storage/AI) | [operations](docs/operations.md) + [decisions](docs/decisions.md) |
| triage thresholds/questions | [ai-triage](docs/ai-triage.md) |
| `amenity-defs.ts` | nothing (derived) |
| a registry | nothing (derived) |

## Scripts
<!-- gen:scripts -->
`dev` · `dev:api` · `dev:web` · `build` · `check` · `typecheck` · `lint` · `format` · `test` · `db:generate` · `db:migrate` · `db:deploy` · `db:studio` · `db:seed` · `db:doctor` · `triage` · `api:routes` · `mobile:build` · `mobile:sync` · `infra:up` · `infra:down` · `db:grant-admin` · `db:export-labels` · `e2e` · `docs:generate` · `docs:check` · `mobile:prepare` · `mobile:web-icons` · `db:bootstrap`

Run `bun run <name>`; each is one line in the root `package.json`.
<!-- /gen -->

## Docs
| | |
|---|---|
| [architecture](docs/architecture.md) | layers, request flow, seams, build targets, deploy |
| [data-model](docs/data-model.md) | ERD, deletion rules, schema choices (the schema file is truth) |
| [api](docs/api.md) | tiers, CRUD matrix, conventions, auth providers, roles & permissions |
| [features](docs/features.md) | places, suggestions, images, communities, favorites — one section each |
| [ai-triage](docs/ai-triage.md) | pipeline, policy, providers, how to run |
| [operations](docs/operations.md) | env vars, deploy (Vercel or Docker), mobile build, ops, rename, swap auth |
| [decisions](docs/decisions.md) | why it is like this (short ADR log) |
| `docs/dumps/` | session snapshots; never authoritative |

Docs describe the shape, the reasons, and the code. `bun run docs:generate` writes the facts that code declares
(env vars, permissions, scripts) into the docs. `bun run check` fails when they drift.
