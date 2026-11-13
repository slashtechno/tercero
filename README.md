# Tercero

A catalogue of **third places**: the cafés, libraries, parks, trails, and courts where people spend time outside
home and work. Each place shows what matters before you go. It shows if it is free, if it has restrooms, Wi-Fi,
outlets, step-free access, parking, and bike space, if it is open now, and what the vibe is.

Anyone can browse. Members suggest new places and corrections. Moderators review each suggestion before it goes
live. The app serves many communities (cities or regions), and an admin adds a new one in the browser.

## Run it locally
You need [Bun](https://bun.sh) and Docker.

```
bun install
bun run infra:up                 # Postgres in Docker on localhost:5433
cp .env.example .env             # defaults: dev sign-in (any name, localhost only), photos on disk
bun run db:migrate && bun run db:seed
bun run dev                      # api on :8787, web on :5173
```

Open http://localhost:5173 and sign in on the **Me** tab with any name. To try the review side, run
`bun run db:grant-admin <name>` and reload. A **Staff** tab appears. Then add a place from any community page and
approve it under Staff.

## How it fits together
- **Members never edit the catalogue directly.** They send *suggestions*. Staff approve them, and approval applies the change.
- **Registries describe the data.** The fields on a place (Wi-Fi, parking, noise, and so on), the categories, and the
  roles are lists in `packages/shared/src/registries`. Add an entry and the form, the place page, the filters, and the
  review screen all update.
- **Outside services sit behind interfaces.** Sign-in, photo storage, email, the map, and AI triage each have a
  `providers/` folder. You change a vendor with an environment variable, and no caller changes.
- **Business rules live in `packages/core`.** API routes and batch tools only call it.
- **One web codebase, three builds.** Vercel, Docker (Node), and the Capacitor mobile app share every route.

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

Running costs $0: Vercel and Neon free plans, any S3-compatible bucket for photos, and a daily GitHub Actions backup.

## Docs
| | |
|---|---|
| [architecture](docs/architecture.md) | layers, request flow, build targets, **how to extend the app**, and what to run before a commit |
| [features](docs/features.md) | places, suggestions, photos, communities, favorites: what each does and why |
| [data-model](docs/data-model.md) | the database diagram, deletion rules, schema choices |
| [api](docs/api.md) | the four tiers, the CRUD matrix, roles and permissions |
| [operations](docs/operations.md) | environment variables, deploying (Vercel or Docker), backups, photo storage, the mobile build |
| [ai-triage](docs/ai-triage.md) | the optional triage batch: pipeline, policy, providers |
| [decisions](docs/decisions.md) | why it is built this way |
| `docs/dumps/` | old session notes; never authoritative |

The schema, the registries, and `packages/config/src/spec.ts` are the source of truth. Docs explain the reasons and
the shape. `bun run docs:generate` writes the facts that code declares (environment variables, roles, scripts), and
`bun run check` fails when they drift.

## Scripts
<!-- gen:scripts -->
`dev` · `dev:api` · `dev:web` · `build` · `check` · `typecheck` · `lint` · `format` · `test` · `db:generate` · `db:migrate` · `db:deploy` · `db:studio` · `db:seed` · `db:doctor` · `triage` · `api:routes` · `mobile:build` · `mobile:sync` · `infra:up` · `infra:down` · `db:grant-admin` · `db:export-labels` · `e2e` · `docs:generate` · `docs:check` · `mobile:prepare` · `mobile:web-icons` · `db:bootstrap`

Run `bun run <name>`; each is one line in the root `package.json`.
<!-- /gen -->
