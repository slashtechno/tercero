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

`apps/api/src/tiers.test.ts` fails if a route is outside a tier. Communities carry no permissions: staff lists
take `?communityId=` purely as a filter. Rule of thumb for placing an endpoint: reversible content work → `/staff`;
structure, people, or anything irreversible → `/admin`.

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

Not exposed on purpose: raw queries, bulk deletes, editing someone else's profile, editing a suggestion's
payload after submission (reject and resubmit).

## Conventions
- Inputs: `validate(target, schema)` with schemas from `@tercero/shared`. Never `zValidator` directly (the 400
  literal it returns is what lets the web client separate error from success types).
- Parent params: `param(c, 'communityId')`. Errors: throw `DomainError` (core) or `HTTPException`; the single
  mapper in `http/errors.ts` produces `{ error: { code, message, details? } }`.
- Responses pass through `serializePlace` / `serializeImage` so storage keys become URLs.
- Every list is cursor-paginated: `{ items, nextCursor }` (plus extras like `unread`), next page via
  `?cursor=<nextCursor>&limit=` (1-100, default 30). Cursors are keyset: the last item's sort value plus its id
  (`shared/cursor.ts`, `repositories/pagination.ts`), so rows added or deleted between pages never skip or repeat
  results, even if the cursor row is gone. Clients treat them as opaque; a malformed one is a 400. Bounded by design, not
  paged: taxonomy (`/public/categories`, `/public/tags`), `/public/communities`, the leaderboard (top 10), and the CSV export.
- Error codes are whatever `http/errors.ts` maps (a `ZodError` from a service → 400 `VALIDATION`; the global
  `bodyLimit` → 413 `TOO_LARGE`); the client treats unknown codes as `ERROR`.
- Place lists are name-ordered by default. `sort=relevance` (default when `q` is set; Postgres full-text) and
  `sort=distance` (needs `near`) rank every matching place in memory (cursor = rank or distance + id);
  `openNow=true` filters on structured hours and keeps scanning until the page is full
  (`packages/core/src/places/list.ts`).
- A merged place answers 404 with `details.movedTo` = the surviving slug; the web redirects.
- Abuse limits: DB-count quotas in core (`MAX_PENDING_SUGGESTIONS`, `MAX_PENDING_IMAGES` per member) → 429
  `RATE_LIMITED`. No in-memory rate limiter (serverless); rely on the platform for request floods.

## Identity (`packages/auth`)
`AuthProvider { verifyRequest, fetchIdentity, deleteUser }`, chosen by `AUTH_PROVIDER`:

| Provider | Verifies | Notes |
|---|---|---|
| `dev` | `x-dev-user: <name>` header | refused in production and unless every `API_CORS_ORIGINS` entry is localhost or a private-network address |
| `clerk` | session cookie or `Authorization: Bearer`, from `API_CORS_ORIGINS` + Capacitor origins only | `@clerk/backend`; no webhooks |

Each authenticated request finds or creates the `User` by `(provider, subject)` (safe when first requests race) and
builds `Principal { userId, role }` (`core.resolveCaller`). Email and private names are pulled from the vendor at
most once a day, best effort; nothing relies on the vendor pushing changes. A deleted account answers 401
`ACCOUNT_DELETED` (the web signs out), and if the vendor still has it, the delete is retried on that request.
Web: the `session` store is filled by `providers/ClerkBridge` or `providers/DevBridge`; only files in
`apps/web/src/lib/auth/providers/` import `svelte-clerk`. Sign-in accepts `?next=` (same-origin paths only).

## Roles <a id="permissions"></a>
One role per user (`User.role`), for the whole app; bootstrap the first admin with `db:grant-admin`. Code:
`packages/authz/src/policy.ts` (`hasRole`, `canRemovePending`). The table is generated from `roleInfo` in
`packages/shared/src/registries/roles.ts`, which the admin role picker also shows.

<!-- gen:roles -->
| Role | Can |
|---|---|
| `MEMBER` | Suggest places and updates, upload photos, check in, favorite, follow communities. |
| `MODERATOR` | Everything a member can, in every community: review suggestions and photos, edit, close, archive and merge places, view history, export CSV. Nothing a moderator does is irreversible. |
| `ADMIN` | Everything a moderator can, plus create/edit/delete communities, manage categories and tags, set roles, and permanently delete places. |
<!-- /gen -->

Per-community moderators were removed on purpose ([decisions](decisions.md#0008)). If one ever becomes necessary,
add an optional list of communities to the user and check it in the `/staff` tier only.

The web calls the same functions to show/hide UI, never as the only check.
