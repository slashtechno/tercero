# Development

How to run the app, change it, and check your work. Read [architecture](architecture.md) first if you want the map.

## Run it locally
You need [Bun](https://bun.sh) and a Postgres database (the Docker and CI setup use version 17). Pick one:

- **Postgres.app or any Postgres you already run.** Create a database (`createdb tercero`) and set `DATABASE_URL` in
  `.env`, for example `postgresql://localhost:5432/tercero`.
- **Docker.** `bun run infra:up` starts Postgres on port 5433, which matches the default `DATABASE_URL` in
  `.env.example`.

```
bun install
cp .env.example .env             # then set DATABASE_URL if you are not using the Docker database
bun run db:migrate && bun run db:seed
bun run dev                      # web on http://localhost:5173, api on :8787
```

Open http://localhost:5173 and sign in on the **You** tab with any name. To try the review side, run
`bun run db:grant-admin <name>` and reload. A **Staff** tab appears. Add a place from a city page. Staff can
publish it at once or send it for review; a member's suggestion waits under Staff.

The Docker database uses port **5433**, so it does not clash with a Postgres already on 5432. Dev sign-in starts only when every `API_CORS_ORIGINS`
entry is localhost or a private-network address, so you can test on a phone over the LAN. Photos are off until `STORAGE_PROVIDER=local` is set in `.env` (the sample `.env.example` leaves it commented out). To try the `s3` photo
provider locally, start the optional MinIO container (`--profile s3`).

## Commands
| Command | Use it to |
|---|---|
| `bun run check` | run every check CI runs: generated docs, types (including the web app), lint, tests |
| `bun run e2e` | run the browser test of the suggest → approve loop, then delete the test data it made (first time: `bunx playwright install chromium` in `apps/web`) |
| `bun run db:migrate --name <x>` | create and apply a migration after you change `schema.prisma` |
| `bun run db:deploy` | apply pending migrations only (CI, production) |
| `bun run db:seed` | add a demo city and sample places |
| `bun run db:grant-admin <name>` | make a user an admin by name |
| `bun run db:studio` | browse the data in a web UI |
| `bun run db:doctor` | report data problems; `--fix` applies the safe repairs |
| `bun run docs:generate` | rewrite the parts of the docs that code declares (env vars, roles) |
| `bun run api:routes` | list every API route |

Every script is one line in the root `package.json`.

Two scripts take pictures of the live site and are run by file, because few people need them:
- `bun apps/web/screenshots.ts` retakes `docs/screenshots`. Look at the pictures before you commit them.
- `bun apps/web/social.ts Oshkosh 2` draws an Instagram story and post of a city into `scratch/social`, which is not in git. The
  number is how many cities the story names (0 for none).

## Change something
Each recipe lists every file you touch. If a recipe needs more files than it lists, the seam is wrong; fix the seam.

**Show a distance or a setting.** The API sends distances in km. Show them with `distanceText()` (`lib/format/distance.ts`), which
uses the person's units. Display settings (units, theme) live in `lib/preferences.svelte.ts`, are saved per device,
and have controls in `features/profile/Appearance.svelte`. To add one, add a field to the store and a control there.
Dark colours are the `data-theme` blocks in `app.css`.

**Add or change something people can say about a place (a fact).** Edit `packages/shared/src/registries/fact-defs.ts`.
Validation, the form, the place page, filters, and the suggestion diff all derive from it. `quick` puts the fact on list
rows and in the filters.

**Add an endpoint.** Pick the tier (`/public`, `/me`, `/staff`, `/admin`) and add the route to
`apps/api/src/features/<feature>/<tier>.routes.ts`. The tier applies auth where it is mounted, so a handler never
checks the role. Put the business rule in `packages/core`, and call it from the handler. Use `validate(...)` for
inputs. Add the row to the CRUD matrix in [api](api.md). On web, add a `Data<Api[...]>` type to
`apps/web/src/lib/api/types.ts` and call the endpoint with `unwrap()`.

**Add a web list, form or filter.** Pick the helper that already exists:
- A long list: `Paged` (`lib/api/paged.svelte.ts`) holds the pages and drops stale responses. `PagedList` (`$ui`) shows it with a spinner, an error with Retry, an empty state and `LoadMore`. For a search box, call `debouncedReload`.
- A button that waits for a request: `Busy` (`lib/forms/busy.svelte.ts`). Buttons that share one name their action, so only the pressed one spins. A form with fields uses `createForm`, which has it built in.
- A row with a title and a line under it: `ListRow` (`$ui`). A review status: `StatusBadge`. A set-apart text or warning: `Note`.
- A moment: `Time` (`$ui`) shows "2 weeks ago", and the exact time in the reader's time zone on hover or tap. In a plain string, call `timeAgo`.
- A person on a staff screen: `PersonLink` (`lib/features/staff`), or `personName` in a plain string. They add the role, and say "you" for the reader.
- One thing a page loads: `Loaded` (`lib/api/loaded.svelte.ts`), shown by `LoadedView` (`$ui`), with the same spinner, error and Retry.
- A link to a staff page: add `fromHere(page.url)` (`features/staff/back.ts`), so Back on that page returns to the right tab.
- A form: `createForm` (`lib/forms/form.svelte.ts`) validates with the shared zod schema and shows server errors next to the fields.
- Filters that belong in the address bar: `urlState` (`lib/url/params.svelte.ts`). `setUrlParam` sets one value. `urlTab` keeps the open tab there, and `urlText` the text of a search box.
- A link to a place: `placeHref`. Changing a listed place: `PlaceEditor`, which saves or sends it for review by role.
- A form for a place: `PlaceForm`. Give it `baseline` to edit an existing place; `onsubmit` then gets only what changed.
- A page that needs an account: wrap it in `RequireRole` (`lib/auth`) with `role="MEMBER"`. Pages under `/staff` and `/admin` have the gate in their layout.

**Add a category of place.** Add a line to `packages/shared/src/registries/categories.ts`; for a new icon, also one in `registries/icons.ts` and
`lib/ui/icons.ts`. Everything else follows from the list. To remove one, also write a migration that gives its places another slug.

**Add a suggestion type.** Edit `registries/suggestion-types.ts` and add the variant to `schemas/suggestion.ts`. Add
the `case` to `applyPayload` in `packages/core/src/suggestions/service.ts`. Copy
`routes/add/+page.svelte` for the form. Add the Prisma enum value and run `bun run db:migrate --name …`.

**Add a vendor (storage, auth, email, map, analytics).** Write one file in the seam's `providers/` folder. Add one `case` to
the seam's factory. Add its variables to `packages/config/src/spec.ts`. Callers do not change.

## Before you commit
Run `bun run check` (generated docs, typecheck including the web app, lint, tests). If you changed the suggest or
review flow, or the web shell, also run `bun run e2e`. CI runs both, and the node build.

| You changed | Also update |
|---|---|
| `schema.prisma` | a migration; the ERD and deletion table in [data-model](data-model.md) |
| an API route | the CRUD matrix in [api](api.md) (`bun run api:routes` lists the routes) |
| `registries/roles.ts` | run `bun run docs:generate` (it rewrites the table in [roles-and-auth](roles-and-auth.md)) |
| an env var | `packages/config/src/spec.ts`, then `bun run docs:generate` |
| a provider | [deploying](deploying.md) or the page for that seam ([email](email.md), [photos](photos.md), [roles-and-auth](roles-and-auth.md)), and [decisions](decisions.md) |
| `fact-defs.ts` or another registry | nothing (derived) |

## Other changes
- **Swap the sign-in provider.** See [roles-and-auth](roles-and-auth.md#add-or-swap-a-provider) and [decision 0002](decisions.md#0002).
- **Rename the project.** The web app reads its name from `packages/shared/src/brand.ts` (`name`, `slug`, `repository`, `tagline`,
  `description`). A test fails if `apps/web/src` hard-codes the old name. `slug` is also the `tercero://` link scheme and
  the prefix of saved browser state, so changing it signs users out of saved filters. Files that cannot import
  `brand` need a manual edit:
  - `mobile/capacitor.config.ts` (`appId`, `appName`) and `mobile/native.yaml` (permission text, `CFBundleURLName`, URL
    scheme in iOS and Android blocks; the scheme must equal `brand.slug`)
  - `packages/config/src/spec.ts` (`EMAIL_FROM` default and the examples), then `bun run docs:generate`
  - `scripts/backup.sh` (file name and bucket prefix; old backups keep the old prefix), `.github/workflows` (database
    names, artifact names), `docker-compose*.yml`, `mobile/assets/logo.svg` comment
  - `@tercero/` in every `package.json` and import: replace it everywhere, then run `bun install`
  - the README title, then the folder name
  Run `bun run check` at the end. It finds leftovers in the web code and stale generated docs.

## When something is wrong
| You see | Cause and fix |
|---|---|
| No **Staff** tab after signing in | Your user is a `MEMBER`. Run `bun run db:grant-admin <name>`, then reload. |
| The API exits with "AUTH_PROVIDER=dev is only allowed outside production…" | `AUTH_PROVIDER=dev` only starts when every `API_CORS_ORIGINS` entry is localhost or a private address. |
| A new suggestion is not on the map | It is `PENDING`. A moderator must approve it under *Staff → Suggestions*. |
| A photo upload answers 503 | Storage is off (`STORAGE_PROVIDER` unset) or unreachable. Check `STORAGE_PROVIDER` and the `S3_*` values ([photos](photos.md)). |
| Migrations fail on Neon | They need the direct connection. Set `DATABASE_URL_UNPOOLED` ([database](database.md)). |
| A preview deploy has no new tables | By design, previews skip migrations. Production applies them at build ([deploying](deploying.md)). |
| `bun run check` says docs are out of date | Run `bun run docs:generate` and commit the result. |

## CI
`.github/workflows/check.yml` must pass on `main` and on pull requests. It starts Postgres, applies migrations, runs
`bun run check` and builds the web app with `BUILD_TARGET=node`. Then it seeds data and runs `bun run e2e`.
