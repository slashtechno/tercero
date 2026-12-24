# Decisions

Short log of choices that are not obvious from the code. Supersede an entry rather than deleting it.

## 0001 — Prisma 7 over Drizzle <a id="0001"></a>
`schema.prisma` doubles as readable data-model documentation; `onDelete` is declarative; migrations are
familiar; v7 has no Rust engine so Bun/serverless are fine. Repositories in `packages/db` are the only Prisma
callers, so a later swap touches one package.

## 0002 — Clerk behind an auth seam <a id="0002"></a>
Users have internal ids; the only vendor link is `(authProvider, authSubject)`. Providers implement
`AuthProvider`; the web wraps the SDK in a `session` store + bridge components. Cost: no Clerk organizations
(roles live in our DB instead). Email is not the key, because people change addresses and addresses get reassigned. It is
used once, to reconnect an account whose old login is gone.

## 0003 — Members change data only through suggestions <a id="0003"></a>
Keeps the catalog trustworthy with tiny staff, gives one review surface for humans and AI, and every change is
auditable. Growth is gated by review throughput; bulk review is the release valve (see [0028](#0028)).

## 0004 — Uploads pass through the API <a id="0004"></a>
Browser resizes (≤ 2048 px WebP, ≤ 3 MB), API validates and calls `StorageProvider.put`. One client path for
`local`/`s3` (Blob was removed in [0014](#0014)), and 3 MB fits Vercel's 4.5 MB body limit. Revisit with
presigned S3 uploads if images become large or numerous.

## 0005 — SSR for public pages, client-only for authenticated areas <a id="0005"></a>
The SSR path never needs a user token, so one set of route files works on Vercel, in Docker and inside the
native shell. `/me`, `/staff`, `/admin`, `/sign-in`, `/sign-up` set `ssr = false`. No `+page.server.ts` or form actions anywhere.

## 0006 — Community-scoped roles from day one (superseded by 0008) <a id="0006"></a>
Owner's call: upfront complexity over later rework. `User.globalRole` + `CommunityMembership.role`; staff routes
carry `:communityId` in the URL so scope is explicit and enforced.

## 0007 — Docs: one README, few topic docs <a id="0007"></a>
Audience is one returning developer and maybe a friend. Entry point is the README (what it is, how to run it, and a
"find an answer" table); `docs/` holds one file per question. Docs point at code for anything the code declares.

## 0008 — One global role; communities carry no permissions <a id="0008"></a>
Supersedes 0006. Per-community roles meant every staff route had to prove each id belonged to the URL's community
(one IDOR slipped through), plus a members UI and join/leave rules. Owner's call: multiple cities, but moderators
are trusted everywhere. `User.role` = MEMBER/MODERATOR/ADMIN; `/staff` = reversible content work,
`/admin` = structure, people, irreversible. If per-city
moderators are ever needed, add an optional community list checked only in the `/staff` tier.

## 0009 — Full-text search via a generated column <a id="0009"></a>
`Place.searchVector` is a Postgres `GENERATED … STORED` tsvector (name > description > address, `simple` config,
prefix matching, accents folded by the `fold_accents` SQL function on both the column and the query: Unicode NFD with combining marks removed, so "Quán Cà Phê" matches "quan ca phe") with a GIN index. Prisma can't express generated columns, so the migration is hand-edited and the
schema declares it `Unsupported` with `dbgenerated(<Postgres's own rendering>)` to avoid drift. It is the app's one
raw query (`placesRepo.search`). Place lists score every match in memory and page with a keyset cursor (score + id), so inserts and deletes between
pages change nothing already seen; cost grows with the matches per request, fine for a community catalog, revisit at
tens of thousands of places.

## 0010 — Place history is an event log, not suggestion rows <a id="0010"></a>
Staff edit and remove places directly, which never produce suggestions. `PlaceEvent` (written only by
core place services) records CREATED/UPDATED (before/after of changed fields)/STATUS_CHANGED, links the
suggestion that caused it, and powers the staff history view. A public feed of it on the city page was dropped: it did not help anyone choose a place.

## 0011 — Email via Resend behind a seam; no push yet <a id="0011"></a>
`notify()` always writes an in-app `Notification` row, then emails through `EmailProvider` (`log` locally,
`resend` in production; add providers as files). Native push is deferred: APNs needs a paid Apple Developer
account and sideloaded builds can't hold the push entitlement. When that changes, push is another delivery
channel inside `notify()`.

## 0012 — Native projects are generated, configured from TS/YAML <a id="0012"></a>
The owner doesn't use Xcode/Android Studio. `mobile/ios` and `mobile/android` stay git-ignored and are recreated
by `mobile:prepare`: `cap add` → Trapeze applies `native.yaml` (permissions, URL scheme) → `@capacitor/assets`
renders icons/splash from `logo.svg` → `cap sync`. Both tools are the ones Capacitor's docs recommend. Revisit
only if a native change can't be expressed in Trapeze; then committing the folders is the fallback.
PWA: Capacitor suggests a manifest + a service worker library (Workbox); SvelteKit's built-in service worker
covers the same app-shell caching without another dependency.

## 0013 — Private names, chosen display name <a id="0013"></a>
Moderators need a name beside a suggestion, not someone's full name. First/last name are private (user + admins);
`displayName` is a separate name defaulting to "First L." that staff see. Visitors see no names, so there is no setting
to hide one.

## 0014 — No Vercel Blob provider; production fails closed <a id="0014"></a>
Amends 0004. The Blob provider kept object URLs in memory, so images broke on every cold start; R2 through the `s3`
provider is the $0 Vercel path, `local` is for Docker. Dev auth ("sign in as any name") is refused unless
`NODE_ENV` isn't production **and** every `API_CORS_ORIGINS` entry is localhost or a private-network address, because `NODE_ENV` alone is one
pasted `.env` away from being wrong; production also refuses localhost URLs at boot.

## 0015 — Accounts stay correct without the auth vendor's webhooks <a id="0015"></a>
Correctness must not depend on the auth vendor reaching us: servers go down and retries run out. So accounts are
deleted in the app (`core.deleteAccount`: scrub the row, drop personal rows, withdraw pending suggestions, then delete
at the vendor; if that last call fails, the next request from the still-valid token retries it), and email and
private names are pulled from the vendor at most once a day (`core.resolveCaller`) instead of pushed. One webhook is
accepted, for an account deleted at the vendor, because people expect to delete it on the same screen as their email and
devices. It is optional, and what it misses shows up in Maintenance. Drift that happens outside the app (an account deleted in the
vendor's dashboard, a file deleted from or added to the bucket) is cleaned up on demand from Admin → Maintenance: read-only checks
that page through the records, one outside request per page of 100, and list what no longer exists there; the admin
then deletes each through the normal single-record delete. No automatic polling, no bulk-delete endpoint.

## 0016 — Amenity fields depend on each other, and some are for members only <a id="0016"></a>
Replaced by [0027](#0027), and the members-only rule by [0032](#0032).

## 0017 — Holiday and special hours are date ranges inside the hours JSON <a id="0017"></a>
`Place.hours` has an `exceptions` list. Each item has `from`, `to` (local dates), `intervals` (empty = closed), and
a `note`. An exception replaces the weekly hours for those dates, so one concept covers holidays, events, and seasonal
closures. "Open now" looks at exceptions first, in the community time zone. Recurring rules ("every 4th Thursday of
November") are not supported: an editor adds the dates each year. Past exceptions stay in the data and are not shown.

## 0018 — A deploy needs no manual step <a id="0018"></a>
The API build on Vercel runs `scripts/migrate-on-deploy.sh`: it applies migrations. Preview
builds and builds without `DATABASE_URL` skip it, so a pull request cannot change the production database. The Docker
image runs the same `db:deploy` at start. The first admin comes from `ADMIN_EMAILS`: a user whose email the sign-in
provider verified, and which is on the list, becomes ADMIN. The `dev` provider never reports a verified email, so it
cannot satisfy the list. `db:grant-admin` remains for local development and end-to-end tests only.
`scripts/backup.sh` runs in a daily GitHub Actions job. It dumps the database and uploads the dump to a private S3 bucket,
so nothing runs on your own server.

## 0019 — The list is a list, and the details wait behind one control <a id="0019"></a>
The goal is that people prefer the app to a map search. A place row shows a colored sign tile, the name, the open state, up to three facts, and the distance. The category sets the color. The list screen has one
search field and one Filters button that opens a sheet. A row of the most used filters was dropped: it repeated the sheet and pushed the places down.
On the place page, key facts come first and each detail group opens on demand. The type is Atkinson Hyperlegible
Next, bundled with the app so the offline build works. Its slashed zero is intentional and stays.

## 0020 — Outside services degrade; the map tile server is configuration <a id="0020"></a>
Photo storage can be down while the rest of the app works. An upload then returns `UNAVAILABLE` (HTTP 503) with a plain
message, and its record is rolled back. A delete removes the records first and leaves an undeletable file for
Admin → Maintenance. A photo that fails to load shows the category tile. Failover between two stores is not built:
it needs a record of which store holds which file. Add it when a real outage shows the need. The map tile server was
hard-coded to the public OpenStreetMap server, which allows light use only. `PUBLIC_MAP_TILE_URL` and
`PUBLIC_MAP_ATTRIBUTION` now set it, and `apps/web/src/lib/map/providers/leaflet.ts` is the only file that reads them. The map is a seam too: components use
`MapView` (`lib/map/types.ts`). To use another library, add a provider file and change `createMap` in `lib/map/index.ts`. Address search is a seam in the same folder (`searchAddress`, default Nominatim; `PUBLIC_GEOCODER_URL` sets the server).

## 0021 — The leaderboard is removed <a id="0021"></a>
A ranking of contributors adds a public score, a route, a query and an opt-out rule. A local-places catalogue does not
need it, and it pushes people to submit many small edits. Research agrees. Rank feedback widens the gap between users (Tsvetkova 2022). The best-supported methods are one-tap confirms, a visible freshness date, and a quick human reply to each suggestion. The app has all three (check-ins, `Freshness`, review notifications).
The CSV export, check-ins and `db-doctor` stay. Each one keeps catalogue data correct. A hobbyist maintainer cannot do that work by hand in SQL. The Capacitor mobile build also stays. The owner asked for it, and the build is generated, so it needs no upkeep until the owner changes it. Remove them only when a real need to do so appears.

## 0022 — Plain English, not ASD-STE100 <a id="0022"></a>
STE rules were applied to the docs, first by hand and then by a model. The result read worse: fragments, lost
reasons, and a hard word limit that split good sentences. The rule is now plain English. Short sentences and one term
per meaning still help, but no tool enforces them. Decisions 0001–0015 and `ai-triage.md` have their earlier text back.

## 0023 — A place listed twice is removed, not merged <a id="0023"></a>
Staff could merge a duplicate into another place. It moved the photos and saves over and redirected the old link, and it needed a screen, a
column, a redirect and a rule that every other change to a place had to check. Duplicates are rare, because *Add a place* and the
review page both warn about them, so they are found before anything hangs on them. Now staff remove the duplicate like any other
place. The cost is that its photos and saves stay behind, and its link says that it may have closed.

## 0024 — Vercel Services: one project, one origin (supersedes the first draft of 0024) <a id="0024"></a>
The web app and the API deploy as two services of one Vercel project (`vercel.json` at the repo root). The API answers
under `/api`, so the website needs no CORS. Only `apps/api/src/index.ts` adds the prefix, so Docker, Bun and the typed
RPC client are unchanged. `PUBLIC_API_BASE_URL=/api` is a relative URL in the browser. For server rendering,
`handleFetch` in `apps/web/src/hooks.server.ts` sends `/api` calls over the network, because SvelteKit would answer
them itself and return 404. The security headers moved into the same file, so they also apply in Docker. Vercel
Services is in beta. Known risks: both services deploy and roll back together; framework detection and workspace
output paths have open bugs; server rendering calls the public URL, so a preview protected by Vercel login can block
it. If Services breaks, the fallback is two Vercel projects (api with Root Directory `apps/api`, web with
`apps/web`, `PUBLIC_API_BASE_URL` set to the api origin, `API_CORS_ORIGINS` set to the web origin).

## 0025 — Docs are organised by the reader's question <a id="0025"></a>
The first docs followed the code: one page per module, with "Paged lists" as the first feature. A reader who asked "how do
emails work?" or "what are the roles?" had to know which module held the answer. Pages now carry the question as their
title (email, roles-and-auth, photos, places, suggestions-and-review). Reference pages (configuration, api, data-model)
stay separate, and code-declared facts are generated. The README holds one table that maps questions to pages. The
deploy, running and mobile guides are split so each opens for one task. Diataxis and Google's documentation guide agree.

## 0026 — Request limits count in Postgres, behind a store seam <a id="0026"></a>
A serverless instance forgets its counts, so an in-memory limiter only limits one instance. Almost every request
already reads Postgres, so the counts go there too: no extra service, no extra variables, the same on every host. The
cost is one write per request, and the limiter cannot shield Postgres itself (the Vercel Firewall does that). The store
sits behind `apps/api/src/rate-limit/store.ts`, so a Redis or Valkey provider replaces it without touching a caller.

## 0027 — What people know about a place is a flat list of facts, with a note per topic (replaces 0016) <a id="0027"></a>
People answer with "yes, but": street parking, two hours; quiet before noon. Fields had four kinds, parents, exclusive
options and extra fields for each "but", and every nuance needed new code. A fact is now true, false or unknown (false only where
"no" has a clear meaning: "No Wi-Fi" helps, "not lively" does not, and a wrong no is worse than none), so
several can hold at once and nothing depends on anything else. The "but" goes in the topic's note. Price levels stay
four plain facts: they are vague across kinds of place, but quick to answer, and the note can hold real prices. The list
stays in code, not in the database: it changes rarely, and a typed file is easier to review than an admin screen.

## 0028 — Review checks replace AI triage; the app has no AI <a id="0028"></a>
The batch gave a verdict and a percentage that nobody could verify, and hid the facts behind it. It rejected on a keyword
without a human, and applied edits for members whose `trustScore` only ever rose, so three easy approvals bought it. It
also needed someone to run it. Now code states facts at the moment of review and only a person approves or rejects. A
member's record is counted from their suggestions, so it can fall and can be opened. It informs the reviewer and unlocks
nothing. A decision model that hinted at adverts and vague reports was tried and dropped: a reviewer sees both at a
glance. The problem worth a model is wrong information, which needs research with sources (see *Later* in the roadmap).

## 0029 — Every change to a place is in one log, whoever made it <a id="0029"></a>
*All suggestions* left out places that staff added, so it looked complete and was not. Staff changes are not suggestions
(nobody reviews them), so the list is now called *Changes* and reads the event log ([0010](#0010)), which has both. The
person who suggested and the person who approved are both named.

## 0030 — A tab opens the same thing every time (replaces part of 0019) <a id="0030"></a>
The logo, *Explore* and sign-in each opened a different page depending on hidden state, and a stale cookie needed a
second one to undo it. *Places* now opens the last city, for everyone. The city is switched from its own name, where
people look for it. *Saved* is a tab because it is the reason to come back. Buttons on the map have words, because an
icon alone had to be tried to be understood. Filters that would find nothing are not offered, so an empty result is rare.

## 0031 — Colour where people browse, quiet where they compare <a id="0031"></a>
For a while every screen was neutral grey with one green, so that a change under review stood out. On the map and in lists
that made every place look the same, and the app felt like an admin tool. Each category now has its colour again, on
its tile, its pin and its filter, always with the pictogram, because not everyone sees colour differences. In a review
only the change itself has colour: red and green for removed and added, amber for what needs attention.

A browser `confirm()` box could not say what a button does, so a question names the action on its button.

## 0032 — Reading needs no account, and one gate asks for one <a id="0032"></a>
The Wi-Fi note was hidden from signed-out people. A café tells its password to anyone who asks, so hiding it only made the
app less useful, and it needed special handling in the API, the form and the filters. Notes are now all public.
Saving on the device without an account was considered and left out: it needs a second store and a merge at sign-in, and
people lose it with their browser data. A tap on *Save* leads to sign-in and then finishes, which costs one step once.

## 0033 — One screen per city, and the address says which (replaces the city part of 0030) <a id="0033"></a>
The app used to work out the city from a cookie, the last map position or the middle of the map, and each of these could
disagree with the others. Now only the address decides, so a link, a reload and the Back button all show the same thing.
Moving the map into another city changes the address, so the rule holds.

One map of everything, with a list that followed it, was tried and dropped: the list kept changing under the reader, and
an empty stretch of map gave an empty list. The list now changes only from one whole city to another. The cost of this
rule is that a list never mixes two cities. Where two are close, the map shows the pins of both.

## 0034 — AI checks run in the moderator's own AI app <a id="0034"></a>
Checking a place means reading several pages and thinking, which takes from seconds to minutes. Doing that in the API needs a model
key, a time limit, and for a slow or local model also a queue and a computer that is always on. A moderator's AI app has all of
this already. So the API offers tools, and the app does the work with whichever model the moderator likes.

The price is that nothing is checked until a moderator asks. The tools can only suggest: the app also reads websites, and a
page could try to give it orders.

## 0035 — `/` for visitors, `/c` for the last city (replaces the rest of 0030) <a id="0035"></a>
`/` used to open the last city for anyone who had seen one, so a visitor who came back never saw what the app is for, and a
second address was needed to show it. Now being signed in decides: a member opens the site to use it, and a visitor gets the
landing page. `/c` alone knows about the last city. `/about` shows the landing page to members too, so that each address does
one thing, whether it is typed, pressed or reloaded.

The last city is the one last on screen, not a setting and not a guess from the location. A setting is one more thing to
keep right, and a guess can be wrong. The city's name is on the screen, and pressing it changes the city.

## 0036 — A place is published or removed <a id="0036"></a>
There were two ways off the app: *closed*, whose link still showed the place, and *archived*, which only staff could see. Moderators had
to choose between them and nobody gained from it. Now there is one, *removed*, and the link of a removed place says that
it may have closed. It stays in the database so that staff can bring it back, and so that a reviewer is told when
someone suggests a closed place again. *Delete* is for what should never have been there, and only admins can do it.

## 0037 — Categories are a list in the code, and there are no tags <a id="0037"></a>
Categories were rows that admins edited, and the list in the code only filled an empty database. So the code, the live site
and a new installation could each have other categories, and nothing would say so. The list changes rarely and its icons are in
the code anyway, so now the code is the only list: a change is a reviewed commit, and every installation has the same one.
The cost is that a new category needs a deploy. Tags were removed: none was ever made, and facts already say what a place has.

## 0038 — The pin decides the city, and nobody files a place by hand <a id="0038"></a>
The form worked out the city from the pin, but the API believed whatever city it was sent, and a place kept its first city for good.
So a moved pin, or a city added next door, left places in the wrong one, and only SQL could split or combine cities. Now the pin is the only
answer, and changing the cities works the places out again. A tool to move places by hand would have been a second answer that
could disagree with the first. The cost is that cities are circles, so a place on the border may land on the wrong side.

## 0039 — Members ask for a city, and an admin adds it <a id="0039"></a>
Letting anyone add a city would fill the list with empty ones. Asking shows where people want the app and costs them one search. It needs
an account: that counts each person once and already has an inbox and an address, so there is no open email box to fill with
other people's addresses.

## 0040 — Link previews draw their own map from vector tiles <a id="0040"></a>
A preview is made by the server when a chat app asks for it, with nobody looking at a map. The public OpenStreetMap tile server
does not clearly allow that, and its finished pictures have labels that are unreadable at chat size. OpenFreeMap gives the shapes
of water, parks and roads for free, so the card draws them in the app's colours. The cost is a second map service and some drawing
code. The ready-made SvelteKit packages for such pictures were not used: the one tried may load its engine from a public CDN while it runs.
