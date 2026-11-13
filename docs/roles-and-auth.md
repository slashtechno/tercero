# Roles and sign-in

This page answers two questions: what roles exist and what each can do, and how someone signs in. It also covers what the app stores about a user, and how the API checks access on every request.

## The three roles

A user has exactly one role, stored on `User.role`. The list below is generated from `roleInfo` in `packages/shared/src/registries/roles.ts`, so the admin role picker and this page never disagree. Run `bun run docs:generate` to refresh it.

<!-- gen:roles -->
| Role | Can |
|---|---|
| `MEMBER` | Suggest places and updates, upload photos, check in, favorite, follow communities. |
| `MODERATOR` | Everything a member can, in every community: review suggestions and photos, edit, close, archive and merge places, view history, export CSV. Nothing a moderator does is irreversible. |
| `ADMIN` | Everything a moderator can, plus create/edit/delete communities, manage categories and tags, set roles, and permanently delete places. |
<!-- /gen -->

Ranks come from `roleRank` in the same file. A higher role always passes a lower role's check, so an admin can do everything a moderator can.

## Becoming an admin

Two ways, and only one of them works in production.

- The `ADMIN_EMAILS` list: when a user's email is on that list **and** the sign-in provider marked the email as verified, `isBootstrapAdmin` in `packages/core/src/users/service.ts` promotes that user to ADMIN on the first request and on later daily refreshes.
- `db:grant-admin` for local development and end-to-end tests.

The `dev` provider never reports a verified email, so it can never satisfy `ADMIN_EMAILS`. A user whose email leaves the list keeps the ADMIN role: the check only ever promotes.

Admins set roles on the user list in the admin area, which calls `setUserRole`. It refuses to demote the last admin and answers 409 with "Can't remove the last admin; make someone else admin first". Without that guard nobody could reach `/admin` again.

## How sign-in works

The `AUTH_PROVIDER` variable picks the provider in `packages/auth/src/factory.ts`.

| Provider | How a request proves who it is |
|---|---|
| `dev` | The `x-dev-user: <name>` header. The name becomes the user. |
| `clerk` | A Clerk session cookie or `Authorization: Bearer`, accepted from `API_CORS_ORIGINS` plus the Capacitor origins only. |

The `dev` provider fails closed. The factory refuses to build it when `NODE_ENV` is `production`, and also unless every `API_CORS_ORIGINS` entry is a localhost, private-network or `.local` host. Those checks live in `onlyPrivateOrigins` and `isPrivateHost`. If the provider is not set to a known name, the factory throws at boot.

Both providers implement `AuthProvider` in `packages/auth/src/provider.ts`. Only files under `providers/` import a vendor SDK. To use a different vendor, add one provider file and one `case` in the factory.

There are no webhooks. Nothing depends on the vendor pushing changes to the app.

On the web, the session store is filled by `providers/ClerkBridge` or `providers/DevBridge` under `apps/web/src/lib/auth`. Sign-in accepts `?next=` and honours same-origin paths only.

## What the app stores about a user

The `User` model in `packages/db/prisma/schema.prisma` is the source of truth. The fields that matter here:

- `authProvider` and `authSubject`: the only link to the vendor. Every other table references the internal `id`, never the vendor id.
- `email`, `firstName`, `lastName`, `avatarUrl`: a copy of what the vendor knows.
- `displayName` and `publicCredit`: the public identity, described below.
- `role`, `trustScore`, `emailNotifications`, plus `createdAt`, `updatedAt`, `identitySyncedAt` and `deletedAt`.

The account is created on the first authenticated request, keyed on the pair `(authProvider, authSubject)`, which is safe when two requests race. The email and private names are copied from the vendor at most once a day (`IDENTITY_TTL_MS`). The lookup gives up after three seconds. If the vendor is slow or down, the request continues with the stored copy, and the attempt is recorded so it is retried the next day rather than on every request.

## Public name and private name

Your first and last name are private: only you and admins see them. `displayName` is the only name other members see, on the activity feed and in credits. It defaults to "First L." and you can change it.

`publicCredit` is a switch, on by default. Turn it off and activity credits no longer name you. The activity feed is public, so a full name must never reach it.

## Deleting an account

You delete your own account with `DELETE /me`; an admin can delete another account from the admin user list. Both routes call `core.deleteAccount`.

The row is scrubbed, not removed, because content and history point at it. In one transaction the app deletes your favorites, community follows, notifications and check-ins, withdraws your pending suggestions, and clears the email, avatar and names. The display name becomes "Former member" and the role drops to MEMBER.

Then the app deletes the account at the vendor. If that call fails, nothing breaks: the deleted account answers 401 `ACCOUNT_DELETED` on its next request, and the app retries the vendor delete then. The web signs out when it sees that error. Deleting the last admin is refused with 409.

## How the API enforces access

The API has four prefixes and nothing else. Gates sit on the tier router, not on single routes: `apps/api/src/tiers`.

| Prefix | Gate | Who gets in |
|---|---|---|
| `/public` | none. A principal may be present, used to personalize and never to gate. | anyone |
| `/me` | `requireAuth` | any signed-in user; ownership of pending items is checked inline |
| `/staff` | `requireAuth` + `requireRole('MODERATOR')` | moderators and admins, in every community |
| `/admin` | `requireAuth` + `requireRole('ADMIN')` | admins |

`apps/api/src/tiers.test.ts` walks the route table and fails when a route sits outside all four prefixes. It also pins the unauthenticated answer.

What you see when a check fails: 401 with "Sign in required" when there is no valid identity, and 403 with "Not allowed" when the role is too low. A route that does not exist answers 404 `NOT_FOUND`. Responses carry the envelope `{ error: { code, message, details? } }` from `apps/api/src/http/errors.ts`.

Authorization itself lives in `packages/authz/src/policy.ts`: `hasRole` for the tier gate, and `canRemovePending` for the one per-resource rule, which lets a member withdraw their own pending suggestion or photo and lets a moderator remove any. The web calls these same functions to hide or show controls, but that is presentation only. The server check is the one that counts.

Which tier a new route belongs to: reversible content work goes to `/staff`; structure, people and anything irreversible goes to `/admin`.

## Why there is one global role

Decision 0008 replaced per-community roles. With those, every staff route had to prove that the id in the URL belonged to the community in the same URL, and one such check was missed. Moderators are now trusted in every community, which removes that whole class of mistake and the members-and-join-rules UI with it. Following a community is a plain `CommunityFollow` row and grants nothing.

If per-city moderators are ever needed, add an optional community list to the user and check it in the `/staff` tier only. Do not bring back a role per community.
