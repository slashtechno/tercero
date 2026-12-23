# API reference

The shape of the HTTP API: the four tiers, which operations exist, and the rules every endpoint follows. Code:
`apps/api/src`. List the real routes with `bun run api:routes`. Who may call each tier is in [roles-and-auth](roles-and-auth.md).

## Tiers: the only four prefixes

`/public`, `/me`, `/staff` and `/admin`. The gate and the caller for each are in [roles-and-auth](roles-and-auth.md#how-access-is-enforced).

`apps/api/src/tiers.test.ts` fails when a route is outside a tier. Cities have no permissions; a staff list takes
`?communityId=` only as a filter. Reversible content work goes to `/staff`. Structure, people and anything irreversible go to `/admin`.

## Operations (CRUD matrix)
Every operation is a row here. Add the row when you add the endpoint.

| Entity | Create | Read | Update | Delete |
|---|---|---|---|---|
| City (`Community`) | admin | public; admin `GET /admin/communities` (places, what they are missing, waiting suggestions) | admin (PATCH is partial). Create and update answer with `moved`: how many places changed city ([why](places.md#how-it-works)) | admin; its places move to the cities that cover them, 409 when one has none |
| City request | member `POST /me/city-requests`; once per person and city, 409 when a city covers it already | admin `GET /admin/communities/requests` (the 50 most wanted, with how many people asked) | – | removed when a city covers it, and the member is told; admin `DELETE /admin/communities/requests?name=&lat=&lng=` dismisses one; goes with the account |
| Filters | – | public `GET /public/communities/:slug/filters`: the ones worth offering in one city (categories with published places, facts some place has, and whether any hours are known) | – | – |
| AI app (MCP) | staff `POST /staff/mcp`: every tool call; it can only send suggestions ([how](ai-app.md)) | staff, the same address; `GET /public/mcp-sign-in` tells the app where to sign in | – | – |
| Place | staff `POST /staff/places` (published at once); members via an approved NEW_PLACE suggestion | public (published, every city; `communityId` narrows): `GET /public/places` is paged, and `GET …/pins` returns every match as a light map pin (same filters, no paging, `truncated` past `MAX_PINS`). `GET /public/communities/:slug/places/:placeSlug` is one place, and `GET /public/places/similar` finds one that is already listed; staff (every status; `communityId` and `status` filter) | staff PATCH / status / merge | admin hard delete only (cascades; removes storage objects) |
| PlaceEvent (history) | core place services only | staff `GET /staff/places/events` (`communityId`, `placeId`, `kind`) | never | cascades with place |
| PlaceImage | member → `PENDING` | public (approved) | staff approve/reject/reorder | staff; `GET /admin/maintenance/photos` lists records whose file is gone; `GET` / `DELETE /admin/maintenance/files` list and remove stored files no record points at |
| Suggestion | member | own, with their direct changes: `GET /me/contributions`; staff `GET /staff/suggestions` (`status`, `communityId`, `placeId`, `submittedById`, `reviewedById`), `GET /staff/suggestions/:id` (with checks and the member's record) | staff review (single, with an optional corrected `payload`, or `review-batch`, ≤ 50; atomic: claim, then apply); member withdraw while pending | never (audit trail; cascades with place or community) |
| Favorite | member | self | – | member |
| Notification | core `notify()` only | self `GET /me/notifications` | self mark read | cascades with user |
| User | on first authenticated request, unless it [reconnects](roles-and-auth.md#how-sign-in-works) an existing account; vendor email refreshed at most daily | self; admin list (`q`, `role`; with each person's record and last contribution) | self profile + email opt-out; admin display name (`PATCH /admin/users/:id`) and role | self `DELETE /me`; admin `GET /admin/users/:id` (counts and record) and its lists `/places`, `/images`, `/check-ins`, `/changes`; `DELETE /admin/users/:id` (409 for the last admin); scrubbed, not removed; deleting a scrubbed account again removes the row when nothing refers to it; `POST /public/account-notices`, called and signed by the sign-in provider, for an account deleted there; `GET /admin/maintenance/accounts` lists accounts the sign-in provider no longer has |
| CheckIn | member `POST /me/places/:placeId/check-ins` | counts on the place; admin `GET /admin/users/:id/check-ins` | never | cascades with place or user |

Also: `GET /staff/waiting` (how many suggestions and photos wait, in every city) and
`GET /staff/places/export.csv?communityId=` (catalog only, no user data; formula-safe cells).

Not exposed on purpose: raw queries, bulk deletes, what a member saved (admins see a count only), and
edits to a suggestion by the member after sending it (withdraw it and send a new one).

## Conventions
- Inputs: call `validate(target, schema)` with schemas from `@tercero/shared`. Do not call `zValidator` directly; the
  400 literal it returns lets the web client separate the error type from the success type.
- Path ids: `validate('param', idParam)` and read `c.req.valid('param').id`. A bad id is then a 400, not a database
  error. Parent params: `param(c, 'communitySlug')`.
- Errors: route files throw `DomainError` (core), never `HTTPException` (`features.test.ts` enforces both rules). The one
  mapper in `http/errors.ts` produces `{ error: { code, message, details? } }`. Rules that refuse a delete live in core
  (`deleteCommunity`), not in the handler.
- Deleting a record answers 204 with no body. A toggle answers the new state instead: `DELETE /me/favorites/:placeId` (`{ favorited }`).
- Responses pass through `serializePlace` / `serializeImage`, which turn storage keys into URLs.
- Every list is cursor-paginated: `{ items, nextCursor }` (build it with `jsonPage` in `http/page.ts`, plus extras like `unread`); the next page comes from
  `?cursor=<nextCursor>&limit=` (1-100, default 30). Cursors are keyset cursors. A cursor holds the sort value of the last item and its id (`shared/cursor.ts`, `repositories/pagination.ts`). Rows added or removed between pages never skip or repeat results, also when the cursor row is gone. Clients treat cursors as opaque; a malformed cursor is a 400. Bounded, not
  paged: `/public/communities` and the CSV export.
- Error codes come from `http/errors.ts`: a `ZodError` from a service gives 400 `VALIDATION`; the global `bodyLimit`
  gives 413 `TOO_LARGE`. The client treats an unknown code as `ERROR`.
- Place lists have no order to choose, except `sort=recent` (the last confirmed first). With `q` the best match comes first (Postgres full-text search), with `near` the
  closest, and otherwise the places we know most about. `openNow=true` filters on the structured hours. All of it is in `packages/core/src/places/list.ts`.
- A merged place answers 404 with `details.movedTo` set to the address of the place that stays (`slug` and `community.slug`). The web redirects.
- Limits that core counts in the database: a member's photos waiting for review (`MAX_PENDING_IMAGES`, 429 `RATE_LIMITED`), the photos of one
  place (`imageLimits`, 409) and one check-in per place in `CHECK_IN_WINDOW_HOURS` (409). A rule that counts first and then writes must run inside
  `withUserLock` (`packages/core/src/guards.ts`). It holds one member's other requests back until the transaction ends.
  Without it, parallel requests all pass the count. Use the context the callback receives, not the outer one.
- Request limits answer 429 `RATE_LIMITED` with `Retry-After`. The list is `packages/shared/src/registries/rate-limits.ts`; the table is generated from it.
  The code explains who is counted and why.

<!-- gen:limits -->
| Requests counted | Counted per | Limit |
|---|---|---|
| Every request with no sign-in | Client IP address | 600 per 60 s |
| Every request from a signed-in account | Account | 600 per 60 s |
| Signed-in requests that change data (POST, PUT, PATCH, DELETE), except those of an AI app | Account | 40 per 60 s |
<!-- /gen -->

Sign-in and roles: see [roles-and-auth](roles-and-auth.md).
