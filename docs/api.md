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
| Community | admin | public (with stats, `following`) | admin | admin; 409 while it has places |
| CommunityFollow | member `PUT /me/communities/:id/follow` | self (`GET /me`) | – | member `DELETE …/follow` |
| Category / Tag | admin (upsert by slug; icon from the icon registry) | public | admin | admin; 409 while in use |
| Place | only via approved NEW_PLACE suggestion | public (published); staff (all, `?communityId=`) | staff PATCH / status / merge | admin hard delete only (cascades; removes storage objects) |
| PlaceEvent (history) | core place services only | staff `GET /staff/places/:id/history`; public feed `GET /public/communities/:slug/activity` | never | cascades with place |
| CheckIn | member `POST /me/places/:id/check-ins` (once per ~day) | counts on the place | – | cascades |
| PlaceImage | member → `PENDING` | public (approved) | staff approve/reject/reorder | uploader while pending; staff any |
| Suggestion | member | own; staff queue | staff review (single or `review-batch`, ≤ 50); member withdraw while pending | never (audit trail; cascades with place) |
| Favorite | member | self | – | member |
| Notification | core `notify()` only | self `GET /me/notifications` | self mark read | cascades with user |
| User | on first authenticated request | self; admin list | self profile + email opt-out; admin role | soft via auth webhook |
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
- Lists are cursor-paginated: `{ items, nextCursor }`, next page via `?cursor=<nextCursor>&limit=`; the cursor is the
  last item's id and the query must order by the same keys it did before (`repositories/pagination.ts`).
- Error codes are whatever `http/errors.ts` maps; the client treats unknown codes as `ERROR`.
- Lists are name-ordered with a cursor by default. `sort=relevance` (default when `q` is set; Postgres full-text) and
  `sort=distance` (needs `near`) return the best `limit` in one page with `nextCursor: null`; `openNow=true` filters
  on structured hours (`packages/core/src/places/list.ts`).
- A merged place answers 404 with `details.movedTo` = the surviving slug; the web redirects.
- Rate limiting: none in-app; rely on the platform. Revisit if abuse appears.

## Identity (`packages/auth`)
`AuthProvider { verifyRequest, fetchIdentity, parseWebhook }`, chosen by `AUTH_PROVIDER`:

| Provider | Verifies | Notes |
|---|---|---|
| `dev` | `x-dev-user: <name>` header | local only; refused when `NODE_ENV=production` |
| `clerk` | session cookie or `Authorization: Bearer` | `@clerk/backend`; webhook `user.deleted` → soft delete |

Each authenticated request upserts the `User` by `(provider, subject)` and builds `Principal { userId, role }`.
Web: the `session` store is filled by `providers/ClerkBridge` or `providers/DevBridge`; only those files import
`svelte-clerk`.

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
