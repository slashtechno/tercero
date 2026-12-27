# Roles and sign-in

Everyone is a member, a moderator or an admin. One role covers the whole app. Cities carry no
permissions.

<!-- gen:roles -->
| Role | Can |
|---|---|
| `MEMBER` | Suggest places and changes, add photos, confirm places, and save them. |
| `MODERATOR` | Review suggestions and photos, and add, edit and remove places, in every city. |
| `ADMIN` | Everything a moderator can, and manage cities, people and maintenance, and delete places for good. |
<!-- /gen -->

## What users see
- **Signed out:** can browse everything public, and set the theme and distance units under *You* (kept in this browser).
  Saving, confirming, adding and uploading lead to one sign-in page that says why. After sign-in the app
  returns to the page you came from, and a save or confirmation is finished for you.
- **Member:** a **Saved** tab, and *Contributions*, *Inbox* and *Settings* under **You**.
- **Moderator:** also a **Staff** tab: *Suggestions*, *Photos*, *Places* and *Changes*. A place there opens
  to read, with *Edit* and *More* (remove).
- **Admin:** also **Admin** (button on Staff): *Cities*, *People*, *Maintenance*.
  A person's page (*People*, or their name on any staff screen) shows everything they did, one tab per kind: suggestions,
  places, photos, check-ins, reviews and changes, each linked to where you can act on it. *Role, name and account* there changes
  the role or the display name, or deletes the account. What someone saved shows only as a count.
- **Settings:** display name, the email switch, a *Sign-in and security* button
  (only when the provider has an account screen), the *Display* choices (units and theme, saved per device), and delete account.
  Only you and admins see your first and last name. Moderators see the display name, "First L." by default. Visitors see no names. A name that reads as
  a staff role ("Moderator") is refused. Staff screens show the role beside the name, and "you" for yourself.

## How sign-in works
**Asking for an account** has one gate, `apps/web/src/lib/auth/gate.svelte.ts`. A button wraps its action in `gated`, and a page
shows `SignInGate`. Each reason and its words are one line in `gateReasons`. The unfinished action waits in the tab's session
storage, not in the URL, so a shared link can never save or confirm something for the person who opens it.

When the provider does not load in the browser, `session.status` is `unavailable`: browsing works, and the places that ask for an
account say that sign-in is not working.

`AUTH_PROVIDER` selects the provider (`packages/auth/src/factory.ts`).

| Provider | Use | How a request proves who it is |
|---|---|---|
| `dev` | local only | header `x-dev-user: <name>`; the sign-in page asks for any name |
| `clerk` | production | Clerk session cookie or `Authorization: Bearer` |

The API refuses `dev` in production, and anywhere `API_CORS_ORIGINS` has a public address ([checks](configuration.md#production-checks)).

Only `clerk` and `dev` exist. `AUTH_PROVIDER` (API, read at start) and `PUBLIC_AUTH_PROVIDER` (web, fixed at build)
only choose between providers that are already written, and must match (the build fails when they differ). An unknown value stops the API at start and
the web build. Another provider is code, not a setting: see *Add or swap a provider* below.

On the first request from a new person the API creates a `User` row, keyed by `(authProvider, authSubject)`. About
once a day it copies the email from the provider. The names are copied only once, because people can change them in Settings. If the provider is slow or down, the request uses the
stored copy.

**When the sign-in provider changes**, or Clerk moves from a development to a production instance, everyone arrives with a
new subject. `reconnectAccount` (`packages/core/src/users/service.ts`) then gives a person their existing account back, with
its role and history, when all of these hold:
- the provider says their email is verified;
- exactly one account that is not deleted has that email;
- the provider no longer knows that account's old subject.

Anyone else starts as a new member. If the provider cannot be asked, the request fails and creates nothing.

Web code reaches the provider only through `apps/web/src/lib/auth/providers/`.

## How access is enforced
Every route sits under one of four prefixes, and the prefix carries the check (`apps/api/src/tiers`):

| Prefix | Needs | Used for |
|---|---|---|
| `/public` | nothing | browsing; signed-in callers get extras such as saved state |
| `/me` | signed in | own suggestions, photos, favorites, inbox, settings |
| `/staff` | moderator or admin | review, edit, remove, history, CSV export, [AI apps](ai-app.md) |
| `/admin` | admin | cities, roles, deletes, maintenance |

Each tier router applies its own gate in `apps/api/src/tiers`: `requireAuth`, plus `requireRole('MODERATOR')` or `requireRole('ADMIN')`. Inside `/me`, handlers only touch what belongs to the caller. No sign-in answers 401. A role that is too low answers 403. `tiers.test.ts` fails if a route is outside the four.
Handlers never check roles. The web uses `hasRole` to hide buttons, but the API check is the real one.

## Become admin
Set `ADMIN_EMAILS` to your email and sign in with that address. The sign-in provider must report it as verified.
The dev provider never does, so locally run `bun run db:grant-admin <name>`. Admins change roles in
*Admin → People*. The last admin cannot be demoted or deleted (409).

## Delete an account
*You → Settings → Delete account*, or an admin in *People*. The row stays, scrubbed: name becomes "Former member",
email and names are cleared, and favorites, notifications and check-ins are removed. Pending suggestions are
withdrawn. Approved content stays. The account is then deleted at the sign-in provider. If that call fails, the next
request answers 401 `ACCOUNT_DELETED` and the app retries it, then signs the user out.

People can also delete their account on the provider's own screen (*You → Settings → Sign-in and security*). The provider then
sends a signed notice to `POST /public/account-notices`, and the account is deleted here in the same way. Two exceptions:
- **The last admin** is kept. They get the account back when they sign up again with the same email.
- **No notice arrives** (the webhook is not set up, or every retry failed). The account stays, and *Admin → Maintenance* lists
  it. Until it is deleted there, signing up again with the same email gives it back, with its role.

## Clerk settings
In the Clerk dashboard (names may change; the reasons hold):

| Setting | Choose | Why |
|---|---|---|
| Email address | required, verified (code or link) | Admin bootstrap trusts only a verified primary email |
| Password | off. Sign in with an email code; passkeys are fine | The app never sees credentials, so any method works. Passwordless means nothing to leak or reset, and a code also proves the email, which admin bootstrap needs. Sign-in then depends on Clerk's email delivery |
| First and last name | off | Optional. Without them the display name is the username, else "Member". Members pick their own in *You → Settings* |
| Username | off, or on if you want a nicer default display name | Not used for anything else |
| Phone number | off | The app never reads it |
| Social logins | fine | They return verified emails |
| Users can delete their own account | on | People expect it on the screen where they manage their sign-in |
| Webhooks (optional) | an endpoint `https://<your site>/api/public/account-notices` for the event `user.deleted` only. Put its signing secret in `CLERK_WEBHOOK_SIGNING_SECRET` | Deletes the account here as soon as someone [deletes it](#delete-an-account) in Clerk. Without it, an admin does that in *Admin → Maintenance* |
| Restricted sign-up (allowlist) | off | The site is public |
| Agents → MCP servers | add `https://<your site>/api/staff/mcp` and allow public clients to connect, only to [connect an AI app](ai-app.md) | Lets an AI app introduce itself, and puts our address in its token. We refuse a token without it |
| Bot protection | on | Free, and the API has no other sign-up defence |

Nothing else is needed: the app reads the profile on first sign-in, then about once a day.
Production needs `API_CORS_ORIGINS` to equal your site's origin, because Clerk tokens are accepted only from there. On Vercel the value is filled in at build time, so redeploy after you add a domain. A refused token is logged as `clerk: request refused (…)`.

## Add or swap a provider
Four edits, and the compiler lists what is missing:
1. **API:** a file in `packages/auth/src/providers/` that implements `AuthProvider` (`packages/auth/src/provider.ts`):
   `oauthIssuer`, `verifyRequest` (which must keep website sign-ins and AI app tokens apart), `fetchIdentity`,
   `existingSubjects`, `deleteUser`, `readNotice`. Only this folder imports the vendor SDK.
2. **API:** one `case` in `packages/auth/src/factory.ts`, plus its variables in `packages/config/src/spec.ts`
   (then `bun run docs:generate`).
3. **Web:** a `Root` and a `Form` component in `apps/web/src/lib/auth/providers/`, one branch in that folder's
   `index.ts`, and the name in `WebAuthProvider` (`apps/web/src/lib/auth/config.ts`). `Root` pushes state into `session`. If the vendor has an account screen, also set `session.manageAccount`; *You → Settings* then shows a *Manage* button for it.
4. **Existing users:** nothing to do. People get their account back when they sign in with the same email
   ([how](#how-sign-in-works)), so `emailVerified` and `existingSubjects` must be right. Do not delete the accounts that
   *Admin → Maintenance* lists until people have had time to return.
Nothing else knows the vendor: routes, roles and the rest of the web app read `session` and the API principal.

## Change it
- **New role or new wording:** edit `packages/shared/src/registries/roles.ts` and run `bun run docs:generate`. The
  check functions are in `packages/authz/src/policy.ts`.
- **New route:** put it under the right prefix in `apps/api/src/features/<feature>/<tier>.routes.ts`. Reversible
  content work goes to `/staff`. Structure, people and anything irreversible goes to `/admin`.
- **New sign-in provider:** see *Add or swap a provider*.
