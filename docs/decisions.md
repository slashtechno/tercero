# Decisions

Short log of choices that are not obvious from the code. Supersede an entry rather than deleting it.

## 0001 — Prisma 7 over Drizzle <a id="0001"></a>
`schema.prisma` doubles as readable data-model documentation; `onDelete` is declarative; migrations are
familiar; v7 has no Rust engine so Bun/serverless are fine. Repositories in `packages/db` are the only Prisma
callers, so a later swap touches one package.

## 0002 — Clerk behind an auth seam <a id="0002"></a>
Users have internal ids; the only vendor link is `(authProvider, authSubject)`. Providers implement
`AuthProvider`; the web wraps the SDK in a `session` store + bridge components. Cost: no Clerk organizations
(roles live in our DB instead).

## 0003 — Members change data only through suggestions <a id="0003"></a>
Keeps the catalog trustworthy with tiny staff, gives one review surface for humans and AI, and every change is
auditable. Growth is gated by review throughput; `trustScore` + triage auto-apply are the release valves.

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
Audience is one returning developer and maybe a friend. Entry point is the README (run, mental model, worked
examples, change map); `docs/` holds one file per topic. Docs point at code for anything the code declares.

## 0008 — One global role; communities carry no permissions <a id="0008"></a>
Supersedes 0006. Per-community roles meant every staff route had to prove each id belonged to the URL's community
(one IDOR slipped through), plus a members UI and join/leave rules. Owner's call: multiple cities, but moderators
are trusted everywhere. `User.role` = MEMBER/MODERATOR/ADMIN; `/staff` = reversible content work,
`/admin` = structure, people, irreversible. Following communities is a plain `CommunityFollow` table. If per-city
moderators are ever needed, add an optional community list checked only in the `/staff` tier.

## 0009 — Full-text search via a generated column <a id="0009"></a>
`Place.searchVector` is a Postgres `GENERATED … STORED` tsvector (name > description > address, `simple` config,
prefix matching, accents folded by the `fold_accents` SQL function on both the column and the query: Unicode NFD with combining marks removed, so "Quán Cà Phê" matches "quan ca phe") with a GIN index. Prisma can't express generated columns, so the migration is hand-edited and the
schema declares it `Unsupported` with `dbgenerated(<Postgres's own rendering>)` to avoid drift. It is the app's one
raw query (`placesRepo.search`). Ranked modes sort every match in memory (id, position, hours only) and page with a keyset cursor (rank or
distance + id), so inserts and deletes between pages change nothing already seen; cost grows with the matches per
request, fine for a community catalog, revisit at tens of thousands of places.

## 0010 — Place history is an event log, not suggestion rows <a id="0010"></a>
Staff edit places directly and merge/close them, which never produce suggestions. `PlaceEvent` (written only by
core place services) records CREATED/UPDATED (before/after of changed fields)/STATUS_CHANGED/MERGED, links the
suggestion that caused it, and powers both the staff history view and the public activity feed.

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

## 0013 — Private names, chosen public name <a id="0013"></a>
Leaderboards and the activity feed are public, so the full name from sign-up must never appear there. First/last
name are private (user + admins); `displayName` is a separate public name defaulting to "First L.", and
`publicCredit` lets anyone opt out of being credited. Existing users were backfilled to "First L." by migration.

## 0014 — No Vercel Blob provider; production fails closed <a id="0014"></a>
Amends 0004. The Blob provider kept object URLs in memory, so images broke on every cold start; R2 through the `s3`
provider is the $0 Vercel path, `local` is for Docker. Dev auth ("sign in as any name") is refused unless
`NODE_ENV` isn't production **and** every `API_CORS_ORIGINS` entry is localhost or a private-network address, because `NODE_ENV` alone is one
pasted `.env` away from being wrong; production also refuses localhost URLs at boot.

## 0015 — The app owns the account lifecycle; no vendor webhooks <a id="0015"></a>
Correctness must not depend on the auth vendor reaching us: servers go down and retries run out. So accounts are
deleted in the app (`core.deleteAccount`: scrub the row, drop personal rows, withdraw pending suggestions, then delete
at the vendor; if that last call fails, the next request from the still-valid token retries it), and email and
private names are pulled from the vendor at most once a day (`core.resolveCaller`) instead of pushed. There is no
webhook endpoint, secret or signature code. Drift that happens outside the app (an account deleted in the
vendor's dashboard, a file deleted from or added to the bucket) is cleaned up on demand from Admin → Maintenance: read-only checks
that page through the records, one outside request per page of 100, and list what no longer exists there; the admin
then deletes each through the normal single-record delete. No automatic polling, no bulk-delete endpoint.
