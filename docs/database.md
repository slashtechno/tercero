# Database

How the app connects to Postgres, how to set it up, and how the schema changes. For the tables and what a delete
removes, see [data-model](data-model.md). For backups, see [operations](operations.md).

## What it needs
Any current Postgres. The app uses no extensions. Search is a generated column that a migration creates. Local
development uses Postgres.app or the Docker database (`docker-compose.dev.yml`). Production uses a Neon free project.
Only the code in `packages/db` talks to it: Prisma 7 with the `pg` driver (`packages/db/src/client.ts`).

## The two connection strings
| Variable | Used for | Which Neon string |
|---|---|---|
| `DATABASE_URL` | the running app | pooled |
| `DATABASE_URL_UNPOOLED` | migrations only (`packages/db/prisma.config.ts`) | direct |

Serverless functions open many short connections, so the app goes through Neon's pooler. A pooler breaks the lock a
migration takes, so migrations need the direct string. `DATABASE_URL_UNPOOLED` is optional: without it, migrations use
`DATABASE_URL`, which must then be a direct address (this is the normal local setup). Neon's Vercel integration sets
both. Each process keeps one client with at most 5 connections.

## Set up locally
```
createdb tercero                       # Postgres.app: no role or password to set up
bun run db:migrate && bun run db:seed  # create the tables, then add a demo community with sample places
```
Set `DATABASE_URL` in `.env` (the default in `.env.example` points at the Docker database on port 5433). To start over,
stop the API, then `dropdb tercero && createdb tercero` and run the second command again.

## Change the schema
1. Edit `packages/db/prisma/schema.prisma`.
2. `bun run db:migrate --name <what-changed>` writes a migration under `packages/db/prisma/migrations` and applies it.
3. Commit the migration with the schema change. Never edit a migration that has been deployed. Write a new one.
4. Update repositories (`packages/db/src/repositories`) and anything that reads the new column.

`Place.searchVector` is a generated column that Prisma cannot declare, so its migration is hand-edited. Read it before
you touch the place name or description columns.

## How production gets its schema
The API build runs `scripts/migrate-on-deploy.sh`, which runs `bun run db:bootstrap`: apply pending migrations, then
upsert reference data (categories). Preview builds skip it. A production build with no `DATABASE_URL` fails. CI runs
`bun run db:deploy` against a service container. A migration that already ran is not undone by a rollback: write a new one.

## Commands
| Command | Does |
|---|---|
| `bun run db:migrate --name <x>` | create and apply a migration (development) |
| `bun run db:deploy` | apply pending migrations only (CI, production) |
| `bun run db:seed` | demo community and sample places (development) |
| `bun run db:bootstrap` | migrations plus reference data (production) |
| `bun run db:grant-admin <name>` | make a user an admin by name (development) |
| `bun run db:studio` | browse the data in a web UI |
| `bun run db:doctor` | report data problems; `--fix` applies the safe repairs |

## Neon defaults
The default `neondb` database and `neondb_owner` role are fine. The app and the migrations both use the owner role, and
Prisma needs a role that can create tables. A second, limited role gains little here.

## Running SQL by hand
Use the UI first. Admin screens cover roles, communities, categories and tags, and `bun run db:doctor` covers common
repairs. When you need SQL:
- **Where:** the Neon console's SQL editor, or `psql "<direct connection string>"`. `bun run db:studio` browses and edits rows.
- **Before a risky change:** create a Neon branch (instant, free). Test there, or keep it as a restore point.
- **Table names are quoted and case-sensitive:** `"User"`, `"Place"`, `"Suggestion"`. Columns are camelCase: `"mergedIntoId"`.
- **Run the repo's tools against production:** `DATABASE_URL=<direct string> bun run db:doctor`. Do not put it in `.env`.

| Task | How |
|---|---|
| Make someone admin | Sign in once, then *Admin → Users*. If you cannot reach that screen: `UPDATE "User" SET role = 'ADMIN' WHERE email = 'you@example.com';` |
| Find a user's sign-in subject | `SELECT id, email, "authSubject", role FROM "User" WHERE email = '…';` |
| Count places per community | `SELECT c.name, count(*) FROM "Place" p JOIN "Community" c ON c.id = p."communityId" GROUP BY c.name;` |
| Delete a place or user | Use the app (*Staff → Places*, *Me → Delete account*). It removes stored files and related rows. Raw `DELETE` leaves files behind. |
| Reset everything | Delete the Neon branch or database, create a new one, redeploy. The build migrates and seeds categories. |

## When something is wrong
| You see | Cause and fix |
|---|---|
| Migrations fail on Neon | They ran through the pooler. Set `DATABASE_URL_UNPOOLED`. |
| `P2021 table does not exist` | The deploy did not migrate. Check the build log for `migrate-on-deploy`. |
| Too many connections | A function reached the pooled limit. Check `DATABASE_URL` is the pooled string. |
