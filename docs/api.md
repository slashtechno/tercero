# API, auth & permissions

Code: `apps/api/src` (tiers, features, http, middleware), `packages/auth`, `packages/authz`,
`apps/web/src/lib/auth`. Route list: `bun run api:routes`.

## Tiers — the only four prefixes

| Prefix | Gate (on the tier router) | Who |
|---|---|---|
| `/public` | none; `principal` may be present for personalization | anyone |
| `/me` | `requireAuth` | signed-in; ownership via `assertCan` inline |
| `/staff/communities/:communityId/…` | `requireAuth` + per-route `requireCan(action)` reading `:communityId` | community moderators/admins |
| `/admin` | `requireAuth` + `requireGlobalAdmin` | the owner |

`apps/api/src/tiers.test.ts` fails if a route is outside a tier or a staff route lacks `:communityId`.

**Scope rule.** `requireCan` proves the caller may act in the community; it cannot know which resource they
named. Any id a staff route accepts (path *or* body) must be loaded and checked against `:communityId`
(404 otherwise) — see the `inCommunity` helpers.

## CRUD matrix (intentional; extend deliberately)

| Entity | Create | Read | Update | Delete |
|---|---|---|---|---|
| Community | admin | public | community admin | admin; 409 while it has places |
| Membership | community admin (`PUT /members`) | community admin; `GET /members/search?q=` (id/name/email) | upsert | community admin |
| Category / Tag | admin (upsert by slug) | public | admin | admin; 409 while in use |
| Place | only via approved NEW_PLACE suggestion | public (published); staff (all) | staff PATCH / status | admin hard delete only (cascades; removes storage objects) |
| PlaceImage | member → `PENDING` | public (approved) | staff approve/reject/reorder | uploader while pending; staff any |
| Suggestion | member | own; staff per community | staff review; member withdraw while pending | never (audit trail; cascades with place) |
| Favorite | member | self | – | member |
| User | on first authenticated request | self; admin list | self profile; admin global role | soft via auth webhook |
| TriageResult | `tools/triage` | in staff views | re-run overwrites | cascades |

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
- Rate limiting: none in-app; rely on the platform. Revisit if abuse appears.

## Identity (`packages/auth`)
`AuthProvider { verifyRequest, fetchIdentity, parseWebhook }`, chosen by `AUTH_PROVIDER`:

| Provider | Verifies | Notes |
|---|---|---|
| `dev` | `x-dev-user: <name>` header | local only; refused when `NODE_ENV=production` |
| `clerk` | session cookie or `Authorization: Bearer` | `@clerk/backend`; webhook `user.deleted` → soft delete |

Each authenticated request upserts the `User` by `(provider, subject)` and builds
`Principal { userId, globalRole, memberships[] }`. Web: the `session` store is filled by
`providers/ClerkBridge` or `providers/DevBridge`; only those files import `svelte-clerk`.

## Permissions <a id="permissions"></a>
Source: `packages/authz/src/policy.ts`. The action table below is generated from its `actionWho` map.

| Axis | Values | Stored |
|---|---|---|
| Global | `MEMBER`, `ADMIN` (passes every check) | `User.globalRole`; bootstrap with `db:grant-admin` |
| Community | `MEMBER`, `MODERATOR`, `ADMIN` | `CommunityMembership.role` |

<!-- gen:permissions -->
| Action | Who (besides global admin, who passes every check) |
|---|---|
| `community:create` | nobody |
| `community:edit` | community ADMIN |
| `community:delete` | nobody |
| `community:members` | community ADMIN |
| `taxonomy:manage` | nobody |
| `user:manage-roles` | nobody |
| `place:edit` | community MODERATOR or ADMIN |
| `place:archive` | community MODERATOR or ADMIN |
| `place:delete` | nobody |
| `suggestion:create` | any signed-in user |
| `suggestion:review` | community MODERATOR or ADMIN |
| `suggestion:withdraw` | the submitter, while pending |
| `image:upload` | any signed-in user |
| `image:moderate` | community MODERATOR or ADMIN |
| `image:delete` | community MODERATOR or ADMIN, or the uploader while pending |
<!-- /gen -->

The web calls the same `can()` to show/hide UI — never as the only check.
