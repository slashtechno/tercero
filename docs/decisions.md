# Decisions

Short log of choices that are not obvious from the code. Supersede an entry rather than deleting it.

## 0001 — Prisma 7 over Drizzle <a id="0001"></a>

`schema.prisma` also gives readable data-model documentation. `onDelete` is declarative. The migrations are familiar. v7 has no Rust engine, so Bun and serverless work. Repositories in `packages/db` are the only Prisma callers. A later swap touches one package.

## 0002 — Clerk behind an auth seam <a id="0002"></a>
Users have internal ids. The only vendor link is `(authProvider, authSubject)`. Providers implement
`AuthProvider`. The web wraps the SDK in a `session` store and bridge components. Cost: Clerk organizations
are not available. Roles live in our DB instead.

## 0003 — Members change data only through suggestions <a id="0003"></a>
This rule keeps the catalog trustworthy with a small staff. It gives one review surface for humans and AI. Every change is auditable. Review throughput limits growth. `trustScore` and triage auto-apply reduce this limit.

## 0004 — Uploads pass through the API <a id="0004"></a>
The browser resizes each image (≤ 2048 px WebP, ≤ 3 MB). The API validates the image and calls `StorageProvider.put`. The app uses one client path for `local` and `s3` (Blob was removed in [0014](#0014)). 3 MB fits in Vercel's 4.5 MB body limit. Revisit this design with presigned S3 uploads if images become large or numerous.

## 0005 — SSR for public pages, client-only for authenticated areas <a id="0005"></a>
The SSR path does not need a user token. So one set of route files works on Vercel, in Docker, and in the native shell. The routes `/me`, `/staff`, `/admin`, `/sign-in`, and `/sign-up` set `ssr = false`. The app has no `+page.server.ts` files and no form actions.

## 0006 — Community-scoped roles from day one (superseded by 0008) <a id="0006"></a>
The owner accepted more complexity now to prevent later rework. The schema uses `User.globalRole` and `CommunityMembership.role`. Staff routes include `:communityId` in the URL. The URL shows the scope, and the code enforces it.

## 0007 — Docs: one README, few topic docs <a id="0007"></a>
The audience is one developer who returns, and possibly a friend. The entry point is the README: how to run, the mental model, worked examples, and the change map. The `docs/` directory holds one file for each topic. Docs point to the code for all items that the code declares.

## 0008 — One global role; communities carry no permissions <a id="0008"></a>

This record supersedes 0006. Per-community roles had a cost. Every staff route had to prove that each id belonged to the community in the URL. One IDOR slipped through. The roles also needed a members UI and join/leave rules. The owner decided: the app serves multiple cities, but moderators are trusted everywhere. `User.role` = MEMBER/MODERATOR/ADMIN. `/staff` does reversible content work. `/admin` does structure, people, and irreversible work. Following a community is a plain `CommunityFollow` table. If per-city moderators are ever needed, add an optional community list. Check that list only in the `/staff` tier.

## 0009 — Full-text search via a generated column <a id="0009"></a>
`Place.searchVector` is a Postgres `GENERATED … STORED` tsvector. It has a GIN index. Its weights are name, then description, then address. It uses the `simple` config and prefix matching. The `fold_accents` SQL function folds accents on the column and on the query. It uses Unicode NFD and removes combining marks, so "Quán Cà Phê" matches "quan ca phe". Prisma cannot express generated columns. Thus the migration is hand-edited. The schema declares the column `Unsupported` with `dbgenerated(<Postgres's own rendering>)` to prevent drift. It is the app's one raw query (`placesRepo.search`). Ranked modes sort every match in memory (id, position, hours only). They page with a keyset cursor (rank or distance + id). Inserts and deletes between pages change nothing already seen. Cost grows with the matches per request. That is fine for a community catalog. Revisit it at tens of thousands of places.

## 0010 — Place history is an event log, not suggestion rows <a id="0010"></a>
Staff edit places directly. Staff also merge or close places. These actions never produce suggestions. Only core place services write `PlaceEvent`. `PlaceEvent` records CREATED/UPDATED (before/after of changed fields)/STATUS_CHANGED/MERGED. The event links the suggestion that caused it. `PlaceEvent` powers the staff history view and the public activity feed.

## 0011 — Email via Resend behind a seam; no push yet <a id="0011"></a>
`notify()` always writes an in-app `Notification` row. Then it sends email through `EmailProvider`. Locally the provider is `log`. In production the provider is `resend`. To add a provider, add a file. Native push stays deferred: APNs needs a paid Apple Developer account. Sideloaded builds cannot hold the push entitlement. When that changes, push is one more delivery channel inside `notify()`.

## 0012 — Native projects are generated, configured from TS/YAML <a id="0012"></a>
The owner does not use Xcode or Android Studio. Git ignores `mobile/ios` and `mobile/android`. `mobile:prepare` recreates both folders. The steps are: `cap add` → Trapeze applies `native.yaml` (permissions, URL scheme) → `@capacitor/assets` renders icons/splash from `logo.svg` → `cap sync`. Both tools are the ones that Capacitor's docs recommend. Revisit this decision only if Trapeze cannot express a native change. In that case, commit the folders as the fallback.
PWA: Capacitor suggests a manifest and a service worker library (Workbox). The built-in service worker in SvelteKit gives the same app-shell caching with no other dependency.

## 0013 — Private names, chosen public name <a id="0013"></a>
The activity feed is public. The full name from sign-up must never appear there. First and last name are private, and only the user and admins can see them. `displayName` is a separate public name, and its default is "First L.". `publicCredit` lets each user opt out of being credited. A migration backfilled existing users to "First L.".

## 0014 — No Vercel Blob provider; production fails closed <a id="0014"></a>
Amends 0004. The Blob provider kept object URLs in memory. Thus images broke on every cold start. R2 through the `s3`
provider is the $0 Vercel path. `local` is for Docker. The app refuses dev auth ("sign in as any name") unless
`NODE_ENV` is not production **and** every `API_CORS_ORIGINS` entry is localhost or a private-network address. A single pasted `.env` can make `NODE_ENV` alone wrong. Production also refuses localhost URLs at boot.

## 0015 — The app owns the account lifecycle; no vendor webhooks <a id="0015"></a>
Correctness must not depend on a connection from the auth vendor. Servers go down and retries stop. The app deletes
the accounts. `core.deleteAccount` scrubs the row, drops personal rows, and withdraws pending suggestions. Then it
deletes the account at the vendor. If that last call fails, the next request from the still-valid token retries it.
The app pulls email and private names from the vendor at most once a day (`core.resolveCaller`). It does not push
them. There is no webhook endpoint, secret, or signature code. Some drift occurs outside the app: the vendor's
dashboard deletes an account, or a file is added to the bucket or deleted from it. You remove this drift on demand
from Admin → Maintenance. The read-only checks page through the records, one outside request per page of 100. They
list what no longer exists there. The admin then deletes each item through the normal single-record delete. There is
no automatic polling and no bulk-delete endpoint.

## 0016 — Amenity fields depend on each other, and some are for members only <a id="0016"></a>
Amends the amenity registry. A field can have `requires: '<parent key>'`. The form shows it, and the API keeps it,
only while the parent has a value. This covers restroom → gender-neutral and cleanliness, and parking → time limit →
enforced. Categories are database rows that an admin can add, so no code depends on a category. A field with
`visibility: 'members'` (the Wi-Fi password) leaves the answer for anonymous callers. `serializePlace` does this on the
server, because a hidden form field still travels in the JSON. `quick: true` makes a yes/no field a filter chip.
The old `cost` field became `price` (a level), `purchaseRequired`, and `localOwned`, because one field answered
three questions. No data migration was needed: no real deploy existed, and unknown keys are ignored.

## 0017 — Holiday and special hours are date ranges inside the hours JSON <a id="0017"></a>
`Place.hours` has an `exceptions` list. Each item has `from`, `to` (local dates), `intervals` (empty = closed), and
a `note`. An exception replaces the weekly hours for those dates, so one concept covers holidays, events, and seasonal
closures. "Open now" looks at exceptions first, in the community time zone. Recurring rules ("every 4th Thursday of
November") are not supported: an editor adds the dates each year. Past exceptions stay in the data and are not shown.

## 0018 — A deploy needs no manual step <a id="0018"></a>
The API build on Vercel runs `scripts/migrate-on-deploy.sh`: it applies migrations and upserts the categories. Preview
builds and builds without `DATABASE_URL` skip it, so a pull request cannot change the production database. The Docker
image runs the same `db:bootstrap` at start. The first admin comes from `ADMIN_EMAILS`: a user whose email the sign-in
provider verified, and which is on the list, becomes ADMIN. The `dev` provider never reports a verified email, so it
cannot satisfy the list. `db:grant-admin` remains for local development and end-to-end tests only.
`scripts/backup.sh` runs in a daily GitHub Actions job. It dumps the database and uploads the dump to a private S3 bucket,
so nothing runs on the owner's homelab.

## 0019 — The list is a list, and the details wait behind one control <a id="0019"></a>
The goal is that people prefer the app to a map search. A place row shows a colored sign tile, the name, the open state, up to three facts, and the distance. The category slug sets the color. The list screen has one
search field, one row of categories, and one Filters button that opens a sheet. Follow and About moved to the About
page. On the place page, key facts come first and each detail group opens on demand. The type is Atkinson Hyperlegible
Next, bundled with the app so the offline build works. Its slashed zero is intentional and stays.

## 0020 — Outside services degrade; the map tile server is configuration <a id="0020"></a>
Photo storage can be down while the rest of the app works. An upload then returns `UNAVAILABLE` (HTTP 503) with a plain
message, and its record is rolled back. A delete removes the records first and leaves an undeletable file for
Admin → Maintenance. A photo that fails to load shows the category tile. Failover between two stores is not built:
it needs a record of which store holds which file. Add it when a real outage shows the need. The map tile server was
hard-coded to the public OpenStreetMap server, which allows light use only. `PUBLIC_MAP_TILE_URL` and
`PUBLIC_MAP_ATTRIBUTION` now set it, and `apps/web/src/lib/map/providers/leaflet.ts` is the only file that reads them. The map is a seam too: components use
`MapView` (`lib/map/types.ts`). To use another library, add a provider file and change `createMap` in `lib/map/index.ts`.

## 0021 — The leaderboard is removed <a id="0021"></a>
A ranking of contributors adds a public score, a route, a query and an opt-out rule. A local-places catalogue does not
need it, and it pushes people to submit many small edits. Research agrees. Rank feedback widens the gap between users (Tsvetkova 2022). The best-supported methods are one-tap confirms, a visible freshness date, and a quick human reply to each suggestion. The app has all three (check-ins, `Freshness`, review notifications). The activity feed stays and still hides members who opt out.
The merge tool, the CSV export, check-ins and `db-doctor` stay. Each one keeps catalogue data correct. A hobbyist maintainer cannot do that work by hand in SQL. The Capacitor mobile build also stays. The owner asked for it, and the build is generated, so it needs no upkeep until the owner changes it. Remove them only when a real need to do so appears.
