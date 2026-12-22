# Tercero

A catalogue of **third places**: the cafés, libraries, parks, trails, and courts where people spend time outside
home and work. Each place shows what matters before you go: if it is free, has restrooms, Wi-Fi, outlets, step-free
access, parking, and bike space, if it is open now, and what the vibe is.

Anyone can browse. Members suggest new places and corrections. Moderators review each suggestion before it goes
live, and can connect an [AI app](docs/ai-app.md) to help them check. The app serves many communities (cities or regions), and an admin adds a new one in the browser.

Try it locally with [Bun](https://bun.sh) and Postgres: `bun install`, copy `.env.example` to `.env`, then
`bun run db:migrate && bun run db:seed && bun run dev`. The steps, and the choice of database, are in
[development](docs/development.md#run-it-locally).

## Parts
| Directory | What runs there |
|---|---|
| `apps/web` | SvelteKit app. Builds for Vercel, Docker and the Capacitor mobile shell from the same routes. |
| `apps/api` | Hono API in four tiers: `/public`, `/me`, `/staff`, `/admin`. |
| `packages/` | `core` (business rules), `db` (Prisma), `shared` (schemas, registries) and the swappable seams: `auth`, `storage`, `notify`. |
| `tools/` | A database consistency report and the docs generator. |

[architecture](docs/architecture.md) has the full module list and a glossary.

## Find an answer
| You want to know | Read |
|---|---|
| What a place holds, how hours, search, freshness and merging work | [places](docs/places.md) |
| How to connect Claude or another AI app over MCP, and what it may do | [ai-app](docs/ai-app.md) |
| How a change gets into the catalogue; what moderators do | [suggestions-and-review](docs/suggestions-and-review.md) |
| What the roles are, how sign-in works, how to become admin | [roles-and-auth](docs/roles-and-auth.md) |
| How and when the app sends email | [email](docs/email.md) |
| How search results and link previews get their text, and what the sitemap lists | [search-engines](docs/search-engines.md) |
| How photos are uploaded, reviewed and stored | [photos](docs/photos.md) |
| How to run, change and check the code | [development](docs/development.md) |
| How the database connects, migrates and resets | [database](docs/database.md) |
| How the code is organised | [architecture](docs/architecture.md), [data-model](docs/data-model.md), [api](docs/api.md) |
| How to put it on the internet | [deploying](docs/deploying.md), then [configuration](docs/configuration.md) |
| How to keep it healthy (backups, drift checks) | [operations](docs/operations.md) |
| How to build the iOS and Android app | [mobile](docs/mobile.md) |
| Why it is built this way | [decisions](docs/decisions.md) |
| What is planned next | [ROADMAP](ROADMAP.md) |

The schema, the registries, and `packages/config/src/spec.ts` are the source of truth. Docs explain how things work and
why. `bun run docs:generate` writes the facts that code declares (environment variables, roles), and `bun run check`
fails when they drift. Running costs $0: Vercel and Neon free plans, any S3-compatible bucket, and a daily GitHub
Actions backup.
