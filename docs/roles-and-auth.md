# Roles and sign-in

Everyone is a member, a moderator or an admin. One role covers the whole app. Communities (cities) carry no
permissions.

<!-- gen:roles -->
| Role | Can |
|---|---|
| `MEMBER` | Suggest places and updates, upload photos, check in, favorite, follow communities. |
| `MODERATOR` | Everything a member can, in every community: review suggestions and photos, edit, close, archive and merge places, view history, export CSV. Nothing a moderator does is irreversible. |
| `ADMIN` | Everything a moderator can, plus create/edit/delete communities, manage categories and tags, set roles, and permanently delete places. |
<!-- /gen -->

## What users see
- **Signed out:** can browse everything public. Adding, saving, checking in and uploading show a sign-in prompt.
  After sign-in the app returns to the page you came from.
- **Member:** the **Me** tab: *Saved*, *Suggested*, *Inbox*, *Settings*.
- **Moderator:** also a **Staff** tab: the review queue (*Suggestions*, *Photos*, *Places*) and the place editor
  (*Edit*, *History*, *Merge*).
- **Admin:** also **Admin** (button on Staff): *Communities*, *Taxonomy*, *Users*, *Maintenance*.
- **Settings:** public name, a switch to hide your name from credits, the email switch, and delete account.
  Your first and last name are private. Others see only the public name, "First L." by default.

## How sign-in works
`AUTH_PROVIDER` selects the provider (`packages/auth/src/factory.ts`).

| Provider | Use | How a request proves who it is |
|---|---|---|
| `dev` | local only | header `x-dev-user: <name>`; the sign-in page asks for any name |
| `clerk` | production | Clerk session cookie or `Authorization: Bearer` |

The API refuses `dev` in production, and whenever `API_CORS_ORIGINS` includes a public address.

On the first request from a new person the API creates a `User` row, keyed by `(authProvider, authSubject)`. About
once a day it copies the email and names from the provider. If the provider is slow or down, the request uses the
stored copy. Web code reaches the provider only through `apps/web/src/lib/auth/providers/`.

## How access is enforced
Every route sits under one of four prefixes, and the prefix carries the check (`apps/api/src/tiers`):

| Prefix | Needs | Used for |
|---|---|---|
| `/public` | nothing | browsing; signed-in callers get extras such as saved state and members-only fields |
| `/me` | signed in | own suggestions, photos, favorites, inbox, settings |
| `/staff` | moderator or admin | review, edit, close, merge, history, CSV export |
| `/admin` | admin | communities, categories, tags, roles, deletes, maintenance |

No sign-in answers 401. A role that is too low answers 403. `tiers.test.ts` fails if a route is outside the four.
Handlers never check roles. The web uses `hasRole` to hide buttons, but the API check is the real one.

## Become admin
Set `ADMIN_EMAILS` to your email and sign in with that address. The sign-in provider must report it as verified.
The dev provider never does, so locally run `bun run db:grant-admin <name>`. Admins change roles in
*Admin → Users*. The last admin cannot be demoted or deleted (409).

## Delete an account
*Me → Settings → Delete account*, or an admin in *Users*. The row stays, scrubbed: name becomes "Former member",
email and names are cleared, and favorites, follows, notifications and check-ins are removed. Pending suggestions are
withdrawn. Approved content stays. The account is then deleted at the sign-in provider. If that call fails, the next
request answers 401 `ACCOUNT_DELETED` and the app retries it, then signs the user out.

## Change it
- **New role or new wording:** edit `packages/shared/src/registries/roles.ts` and run `bun run docs:generate`. The
  check functions are in `packages/authz/src/policy.ts`.
- **New route:** put it under the right prefix in `apps/api/src/features/<feature>/<tier>.routes.ts`. Reversible
  content work goes to `/staff`. Structure, people and anything irreversible goes to `/admin`.
- **New sign-in provider:** a file in `packages/auth/src/providers/`, a `case` in the factory, and a bridge in
  `apps/web/src/lib/auth/providers/`.
