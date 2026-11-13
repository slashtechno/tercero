# API, auth & permissions

Code: `apps/api/src` (tiers, features, http, middleware), `packages/auth`, `packages/authz`,
`apps/web/src/lib/auth`. Route list: `bun run api:routes`.

## Tiers: the only four prefixes

| Prefix | Gate (on the tier router, `apps/api/src/tiers`) | Who |
|---|---|---|
| `/public` | none; `principal` may be present for personalization | anyone |
| `/me` | `requireAuth` | signed in; ownership checked inline (`assertCanRemovePending`, withdraw = submitter) |
| `/staff` | `requireAuth` + `requireRole('MODERATOR')` | moderators and admins, **every community** |
| `/admin` | `requireAuth` + `requireRole('ADMIN')` | admins |

`apps/api/src/tiers.test.ts` fails when a route is outside a tier. Communities have no permissions; a staff list takes
`?communityId=` only as a filter. To select a tier, use this rule: reversible content work goes to `/staff`; structure,
people, or anything irreversible goes to `/admin`.

## CRUD matrix (intentional; extend deliberately)

| Entity | Create | Read | Update | Delete |
|---|---|---|---|---|
| Community | admin | public (with stats, `following`) | admin (PATCH is partial) | admin; 409 while it has places |
| CommunityFollow | member `PUT /me/communities/:id/follow` | self (`GET /me`) | – | member `DELETE …/follow` |
| Category / Tag | admin (upsert by slug; icon from the icon registry) | public | admin | admin; 409 while in use |
| Place | only via approved NEW_PLACE suggestion | public (published); staff (all, `?communityId=`) | staff PATCH / status / merge | admin hard delete only (cascades; removes storage objects) |
| PlaceEvent (history) | core place services only | staff `GET /staff/places/:id/history`; public feed `GET /public/communities/:slug/activity` | never | cascades with place |
| CheckIn | member `POST /me/places/:id/check-ins` (once per ~day) | counts on the place | – | cascades |
| PlaceImage | member → `PENDING` | public (approved) | staff approve/reject/reorder | uploader while pending; staff any; `GET /admin/maintenance/photos` lists records whose file is gone; `GET` / `DELETE /admin/maintenance/files` list and remove stored files no record points at |
| Suggestion | member | own (without the triage verdict); staff queue | staff review (single or `review-batch`, ≤ 50; atomic: claim, then apply); member withdraw while pending | never (audit trail; cascades with place) |
| Favorite | member | self | – | member |
| Notification | core `notify()` only | self `GET /me/notifications` | self mark read | cascades with user |
| User | on first authenticated request; vendor email/names refreshed at most daily | self; admin list | self profile + email opt-out; admin role | self `DELETE /me`; admin `DELETE /admin/users/:id` (409 for the last admin); scrubbed, not removed; `GET /admin/maintenance/accounts` lists accounts the sign-in provider no longer has |
| TriageResult | `tools/triage` | in staff views | re-run overwrites | cascades |

Also: `GET /staff/places/export.csv?communityId=` (catalog only, no user data; formula-safe cells) and
`GET /public/communities/:slug/leaderboard` (display names, approved suggestions in the last 90 days).

Not exposed on purpose: raw queries, bulk deletes, edits to another member's profile, and edits to a suggestion
payload after submission. To change a payload, reject the suggestion and submit a new one.

## Conventions
- Inputs: call `validate(target, schema)` with schemas from `@tercero/shared`. Do not call `zValidator` directly; the
  400 literal it returns lets the web client separate the error type from the success type.
- Parent params: `param(c, 'communityId')`. Errors: throw `DomainError` (core) or `HTTPException`. The one mapper in
  `http/errors.ts` produces `{ error: { code, message, details? } }`.
- Responses pass through `serializePlace` / `serializeImage`, which turn storage keys into URLs.
- Every list is cursor-paginated: `{ items, nextCursor }` (plus extras like `unread`); the next page comes from
  `?cursor=<nextCursor>&limit=` (1-100, default 30). Cursors are keyset: the sort value of the last item plus its id
  (`shared/cursor.ts`, `repositories/pagination.ts`), so rows added or deleted between pages never skip or repeat
  results, even when the cursor row is gone. Clients treat cursors as opaque; a malformed cursor is a 400. Bounded, not
  paged: taxonomy (`/public/categories`, `/public/tags`), `/public/communities`, the leaderboard (top 10) and the CSV export.
- Error codes come from `http/errors.ts`: a `ZodError` from a service gives 400 `VALIDATION`; the global `bodyLimit`
  gives 413 `TOO_LARGE`. The client treats an unknown code as `ERROR`.
- Place lists use name order by default. `sort=relevance` (default when `q` is set; Postgres full-text) and
  `sort=distance` (needs `near`) rank every matching place in memory; the cursor is the rank or distance plus the id.
  `openNow=true` filters on the structured hours and scans until the page is full (`packages/core/src/places/list.ts`).
- A merged place answers 404 with `details.movedTo` set to the surviving slug. The web redirects.
- Abuse limits: core counts rows in the DB (`MAX_PENDING_SUGGESTIONS`, `MAX_PENDING_IMAGES` per member) and answers 429
  `RATE_LIMITED`. The API has no in-memory rate limiter, because it is serverless; the platform must handle request floods.

## Identity (`packages/auth`)
`AuthProvider { verifyRequest, fetchIdentity, deleteUser }`; `AUTH_PROVIDER` selects it:

| Provider | Verifies | Notes |
|---|---|---|
| `dev` | `x-dev-user: <name>` header | refused in production and unless every `API_CORS_ORIGINS` entry is localhost or a private-network address |
| `clerk` | session cookie or `Authorization: Bearer`, from `API_CORS_ORIGINS` + Capacitor origins only | `@clerk/backend`; no webhooks |

Each authenticated request finds or creates the `User` by `(provider, subject)`, which is safe when first requests
race. It builds `Principal { userId, role }` (`core.resolveCaller`). The API pulls email and private names from the
vendor at most once a day, as a best effort; nothing relies on the vendor to push changes. A deleted account answers
401 `ACCOUNT_DELETED`, and the web signs out. The API retries the delete on that request when the vendor still has the
account. Web: `providers/ClerkBridge` or `providers/DevBridge` fills the `session` store; only
`apps/web/src/lib/auth/providers/` imports `svelte-clerk`. Sign-in accepts `?next=`, same-origin paths only.

## Roles <a id="permissions"></a>
One role per user (`User.role`) for the whole app. The first admin comes from `ADMIN_EMAILS`: a user whose email the
sign-in provider verified and which is on the list becomes ADMIN. Use `db:grant-admin` only for local development and
tests. Code: `packages/authz/src/policy.ts` (`hasRole`, `canRemovePending`). `bun run docs:generate` makes the table
from `roleInfo` in `packages/shared/src/registries/roles.ts`, and the admin role picker shows the same list.

<!-- gen:roles -->
| Role | Can |
|---|---|
| `MEMBER` | Suggest places and updates, upload photos, check in, favorite, follow communities. |
| `MODERATOR` | Everything a member can, in every community: review suggestions and photos, edit, close, archive and merge places, view history, export CSV. Nothing a moderator does is irreversible. |
| `ADMIN` | Everything a moderator can, plus create/edit/delete communities, manage categories and tags, set roles, and permanently delete places. |
<!-- /gen -->

The app removed per-community moderators on purpose ([decisions](decisions.md#0008)). If they become necessary, add an
optional community list to the user and check it in the `/staff` tier only.

The web calls the same functions to show or hide UI elements. These calls are never the only check.
