# Tercero

Find a [third place](https://en.wikipedia.org/wiki/Third_place): somewhere to spend time that isn't home or work. Tercero lists cafés, libraries,
parks, trails and courts, and says what you want to know before you go. Is it open? Is there Wi-Fi, an outlet, a restroom, a step-free entrance? Do you have to buy something?

**[tercero.angad.me](https://tercero.angad.me)** has [Princeton, NJ](https://tercero.angad.me/c/princeton) and a few cities in Wisconsin so far.

![Princeton in Tercero: a list of places with opening hours and amenities, beside a map with their pins](docs/screenshots/city.png)

![Three phone screens: the map of Princeton, the filters with Wi-Fi and Restroom on, and the page of the public library](docs/screenshots/phones.png)

You can browse without an account. Members suggest places and corrections, and confirm that details still hold. A moderator reviews every
suggestion before it goes live, and can connect their own [AI app](docs/ai-app.md) to help check facts. The app itself runs no AI model.

## Run it
You need [Bun](https://bun.sh), and Docker for the database (or [a Postgres you already have](docs/development.md#run-it-locally)).

```
bun install
cp .env.example .env
bun run infra:up
bun run db:migrate && bun run db:seed
bun run dev
```

Open http://localhost:5173. The seed adds a demo city, and you can sign in with any name. To host your own, see [deploying](docs/deploying.md): it fits
the free plans of Vercel, Neon and Clerk, or runs in Docker.

## What is where
| Directory | What runs there |
|---|---|
| `apps/web` | SvelteKit app. The same routes build for Vercel, Docker and the iOS and Android shell (Capacitor). |
| `apps/api` | Hono API in four tiers: `/public`, `/me`, `/staff`, `/admin`. |
| `packages/` | `core` (business rules), `db` (Prisma), `shared` (schemas, lists), and one package per outside service: `auth`, `storage`, `notify`. |
| `tools/` | A database consistency report and the docs generator. |

[architecture](docs/architecture.md) has the full list and a glossary.

## Find an answer
| You want to know | Read |
|---|---|
| What a place holds, how hours, search and freshness work | [places](docs/places.md) |
| How a change gets into the catalogue; what moderators do | [suggestions-and-review](docs/suggestions-and-review.md) |
| What the roles are, how sign-in works, how to become admin | [roles-and-auth](docs/roles-and-auth.md) |
| How photos are uploaded, reviewed and stored | [photos](docs/photos.md) |
| How and when the app sends email | [email](docs/email.md) |
| How search results and link previews get their text, and what the sitemap lists | [search-engines](docs/search-engines.md) |
| How to connect Claude or another AI app over MCP, and what it may do | [ai-app](docs/ai-app.md) |
| How to run, change and check the code | [development](docs/development.md) |
| How the code is organised | [architecture](docs/architecture.md), [data-model](docs/data-model.md), [api](docs/api.md) |
| How the database connects, migrates and resets | [database](docs/database.md) |
| How to put it on the internet | [deploying](docs/deploying.md), then [configuration](docs/configuration.md) |
| How to keep it healthy (backups, drift checks) | [operations](docs/operations.md) |
| How to build the iOS and Android app | [mobile](docs/mobile.md) |
| Why it is built this way | [decisions](docs/decisions.md) |
| What is planned next | [ROADMAP](ROADMAP.md) |

## Contribute
A wrong opening time or a missing café is fixed [in the app](https://tercero.angad.me), not here. For code, open an issue first if the change is
large. `bun run check` must pass, and [development](docs/development.md#before-you-commit) says which docs go with which change.

Maps and addresses come from [OpenStreetMap](https://www.openstreetmap.org/copyright).

## Licence
[AGPL-3.0](LICENSE). You may use, change and host Tercero. If you run a changed version for other people, you must offer them its source code.
