# Roles and sign-in

Everyone is a member, a moderator or an admin. One role covers the whole app. Communities (cities) carry no
permissions.

<!-- gen:roles -->
| Role | Can |
|---|---|
| `MEMBER` | Suggest places and changes, add photos, confirm places, and save them. |
| `MODERATOR` | Review suggestions and photos, and add, edit, close, archive and merge places, in every city. |
| `ADMIN` | Everything a moderator can, and manage cities, categories, tags, people and maintenance, and delete places for good. |
<!-- /gen -->

## What users see
- **Signed out:** can browse everything public, and set the theme and distance units under *You* (kept in this browser).
  Saving, confirming, following, adding and uploading lead to one sign-in page that says why. After sign-in the app
  returns to the page you came from, and a save, confirmation or follow is finished for you.
- **Member:** the **Me** tab: *Saved*, *Contributions*, *Inbox*, *Settings*.
- **Moderator:** also a **Staff** tab: the review queue (*Suggestions*, *Photos*, *Places*) and the place editor
  (*Changes*, *Edit*, *Merge a duplicate*).
- **Admin:** also **Admin** (button on Staff): *Communities*, *Categories and tags*, *Users*, *Maintenance*.
  A person's page (*Users*, or their name on any staff screen) shows everything they did, one tab per kind: suggestions,
  places, photos, check-ins, reviews and changes, each linked to where you can act on it. *Manage account* there changes
  the role or the public name, or deletes the account. What someone saved or follows shows only as a count.
- **Settings:** public name, a switch to hide your name from credits, the email switch, a *Sign-in and security* button
  (only when the provider has an account screen), the *Display* choices (units and theme, saved per device), the
  communities you follow, and delete account.
  Your first and last name are private. Others see only the public name, "First L." by default. A name that reads as
  a staff role ("Moderator") is refused. Staff screens show the role beside the name, and "you" for yourself.

## How sign-in works
**Asking for an account** has one gate, `apps/web/src/lib/auth/gate.svelte.ts`. A button wraps its action in `gated`, and a page
shows `SignInGate`. Each reason and its words are one line in `gateReasons`. The unfinished action waits in the tab's session
storage, not in the URL, so a shared link can never save or confirm something for the person who opens it.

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
once a day it copies the email and names from the provider. If the provider is slow or down, the request uses the
stored copy. Web code reaches the provider only through `apps/web/src/lib/auth/providers/`.

## How access is enforced
Every route sits under one of four prefixes, and the prefix carries the check (`apps/api/src/tiers`):

| Prefix | Needs | Used for |
|---|---|---|
| `/public` | nothing | browsing; signed-in callers get extras such as saved state |
| `/me` | signed in | own suggestions, photos, favorites, inbox, settings |
| `/staff` | moderator or admin | review, edit, close, merge, history, CSV export |
| `/admin` | admin | communities, categories, tags, roles, deletes, maintenance |

Each tier router applies its own gate in `apps/api/src/tiers`: `requireAuth`, plus `requireRole('MODERATOR')` or `requireRole('ADMIN')`. Inside `/me`, handlers check ownership (`assertCanRemovePending`; a withdraw must come from the submitter). No sign-in answers 401. A role that is too low answers 403. `tiers.test.ts` fails if a route is outside the four.
Handlers never check roles. The web uses `hasRole` to hide buttons, but the API check is the real one.

## Connect an AI app <a id="ai-app"></a>
Moderators and admins can let an AI app (Claude, or any app that speaks MCP) check places and look for new ones. Add
`https://<your site>/api/staff/mcp` as a connector in that app, sign in, and ask, for example, "Check the waiting suggestions
in Princeton against each place's website". The app brings its own model and web search; Tercero only answers its questions.

- **What it can do** is the list of tools in `apps/api/src/features/mcp/tools.ts`: read places and waiting suggestions, and send
  suggestions with a source. They land in the review queue under your name, and count toward the limit of waiting
  suggestions (`MAX_PENDING_SUGGESTIONS`). It cannot approve, edit or publish.
- **What it finds about a waiting suggestion** it tells you in the chat. You decide on the Staff page.
- **What it does not see:** who sent a suggestion, and their note.
- **Its token works at this address only** (`verifyToken`). The rest of the API refuses it, so the app cannot act as you there.
- **To disconnect it,** remove the connector in the AI app. Taking away the moderator role also stops it at once.

It needs a sign-in provider with OAuth (`oauthIssuer`): Clerk, with the settings below. With `dev`, a local client sends the
`x-dev-user` header instead.

## Become admin
Set `ADMIN_EMAILS` to your email and sign in with that address. The sign-in provider must report it as verified.
The dev provider never does, so locally run `bun run db:grant-admin <name>`. Admins change roles in
*Admin → Users*. The last admin cannot be demoted or deleted (409).

## Delete an account
*Me → Settings → Delete account*, or an admin in *Users*. The row stays, scrubbed: name becomes "Former member",
email and names are cleared, and favorites, follows, notifications and check-ins are removed. Pending suggestions are
withdrawn. Approved content stays. The account is then deleted at the sign-in provider. If that call fails, the next
request answers 401 `ACCOUNT_DELETED` and the app retries it, then signs the user out.

## Clerk settings
In the Clerk dashboard (names may change; the reasons hold):

| Setting | Choose | Why |
|---|---|---|
| Email address | required, verified (code or link) | Admin bootstrap trusts only a verified primary email |
| Password | off. Sign in with an email code; passkeys are fine | The app never sees credentials, so any method works. Passwordless means nothing to leak or reset, and a code also proves the email, which admin bootstrap needs. Sign-in then depends on Clerk's email delivery |
| First and last name | off | Optional. Without them the public name is the username, else "Member". Members pick their own in *Me → Settings* |
| Username | off, or on if you want a nicer default public name | Not used for anything else |
| Phone number | off | The app never reads it |
| Social logins | fine | They return verified emails |
| Users can delete their own account | off | Deleting in Clerk skips our scrub. Use *Me → Settings → Delete account*, which deletes both. *Admin → Maintenance* finds accounts deleted behind our back |
| Restricted sign-up (allowlist) | off | The site is public |
| OAuth applications → Settings: *Publish CIMD support* and *Include Audience* | on, only to [connect an AI app](#ai-app) | The first lets an AI app introduce itself. The second puts our address in its token, and we refuse a token without it. If an app cannot connect, it may need *Publish DCR support* too |
| OAuth applications → Settings: default scopes | `profile`, `email` | Some AI apps do not ask for any |
| Bot protection | on | Free, and the API has no other sign-up defence |

Nothing else is needed: the app uses no webhooks and reads the profile on first sign-in, then about once a day.
Production needs `API_CORS_ORIGINS` to equal your site's origin, because Clerk tokens are accepted only from there. On Vercel the value is filled in at build time, so redeploy after you add a domain. A refused token is logged as `clerk: request refused (…)`.

## Add or swap a provider
Four edits, and the compiler lists what is missing:
1. **API:** a file in `packages/auth/src/providers/` that implements `AuthProvider` (`packages/auth/src/provider.ts`):
   `oauthIssuer`, `verifyRequest` (which must keep website sign-ins and AI app tokens apart), `fetchIdentity`,
   `existingSubjects`, `deleteUser`. Only this folder imports the vendor SDK.
2. **API:** one `case` in `packages/auth/src/factory.ts`, plus its variables in `packages/config/src/spec.ts`
   (then `bun run docs:generate`).
3. **Web:** a `Root` and a `Form` component in `apps/web/src/lib/auth/providers/`, one branch in that folder's
   `index.ts`, and the name in `WebAuthProvider` (`apps/web/src/lib/auth/config.ts`). `Root` pushes state into `session`. If the vendor has an account screen, also set `session.manageAccount`; Me → Settings then shows a *Manage* button for it.
4. **Existing users:** accounts are keyed by `(User.authProvider, User.authSubject)`. A new vendor issues new
   subjects, so match old rows by email and update both columns before you switch, or everyone becomes a new member.
   Admins keep access if the same address is in `ADMIN_EMAILS`.
Nothing else knows the vendor: routes, roles and the rest of the web app read `session` and the API principal.

## Change it
- **New role or new wording:** edit `packages/shared/src/registries/roles.ts` and run `bun run docs:generate`. The
  check functions are in `packages/authz/src/policy.ts`.
- **New route:** put it under the right prefix in `apps/api/src/features/<feature>/<tier>.routes.ts`. Reversible
  content work goes to `/staff`. Structure, people and anything irreversible goes to `/admin`.
- **New sign-in provider:** see *Add or swap a provider*.
