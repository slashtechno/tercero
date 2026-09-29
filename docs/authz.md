# Auth & authorization

**Owns:** `packages/auth` (who are you), `packages/authz` (what may you do), `apps/api/src/middleware/authz.ts`,
`apps/web/src/lib/auth`.

## Identity (packages/auth)
`AuthProvider { verifyRequest, fetchIdentity, parseWebhook }`. Selected by `AUTH_PROVIDER`:

| Provider | Verifies | Notes |
|---|---|---|
| `dev` | `x-dev-user: <name>` header | local only; refused when `NODE_ENV=production` |
| `clerk` | session cookie or `Authorization: Bearer` | `@clerk/backend`; webhook `user.deleted` → soft delete |

On each authenticated request the API upserts the `User` by `(provider, subject)` and builds a `Principal`
`{ userId, globalRole, memberships[] }`. Handlers never see vendor objects.

Web: `session` store (`$lib/auth`) is filled by `providers/ClerkBridge` or `providers/DevBridge`; components read
`session.signedIn` and call `session.signOut()`. Only `providers/*` import `svelte-clerk`.

## Roles

| Axis | Values | Where |
|---|---|---|
| Global | `MEMBER`, `ADMIN` | `User.globalRole` — bootstrap with `bun run db:grant-admin <subject>` |
| Community | `MEMBER`, `MODERATOR`, `ADMIN` | `CommunityMembership.role` — managed by community admins (`PUT /staff/communities/:id/members`) |

Global `ADMIN` passes every check. The tables below mirror `packages/authz/src/policy.ts`; update both.

| Action | Who (besides global admin) |
|---|---|
| `community:create`, `community:delete`, `taxonomy:manage`, `user:manage-roles`, `place:delete` | nobody else |
| `community:edit`, `community:members` | community ADMIN |
| `place:edit`, `place:archive`, `suggestion:review`, `image:moderate` | community MODERATOR+ |
| `suggestion:create`, `image:upload` | any signed-in user |
| `suggestion:withdraw` | owner, while pending |
| `image:delete` | community MODERATOR+, or owner while pending |

## Where checks happen
- Tier routers gate identity (`requireAuth`, `requireGlobalAdmin`).
- Staff routes gate per action with `requireCan(action)` reading `:communityId` from the URL; handlers then
  confirm the resource belongs to that community (404 otherwise).
- Member routes use `assertCan(principal, action, { ownerId, isPending })` inline.
- The web calls the same `can()`/`isStaffAnywhere()` to show or hide UI — never as the only check.
