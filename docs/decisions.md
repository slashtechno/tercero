# Decisions

Short log of choices that are not obvious from the code. Supersede an entry rather than deleting it.

## 0001 — Prisma 7 over Drizzle <a id="0001"></a>
`schema.prisma` doubles as readable data-model documentation; `onDelete` is declarative; migrations are
familiar; v7 has no Rust engine so Bun/serverless are fine. Repositories in `packages/db` are the only Prisma
callers, so a later swap touches one package.

## 0002 — Clerk behind an auth seam <a id="0002"></a>
Users have internal ids; the only vendor link is `(authProvider, authSubject)`. Providers implement
`AuthProvider`; the web wraps the SDK in a `session` store + bridge components. Cost: no Clerk organizations
(community roles live in our DB instead).

## 0003 — Members change data only through suggestions <a id="0003"></a>
Keeps the catalog trustworthy with tiny staff, gives one review surface for humans and AI, and every change is
auditable. Growth is gated by review throughput; `trustScore` + triage auto-apply are the release valves.

## 0004 — Uploads pass through the API <a id="0004"></a>
Browser resizes (≤ 2048 px WebP, ≤ 3 MB), API validates and calls `StorageProvider.put`. One client path for
`local`/`s3`/`vercel-blob` (Blob has no presigned PUT), and 3 MB fits Vercel's 4.5 MB body limit. Revisit with
presigned S3 uploads if images become large or numerous.

## 0005 — SSR for public pages, client-only for authenticated areas <a id="0005"></a>
The SSR path never needs a user token, so one set of route files works on Vercel, in Docker and inside the
native shell. `/me`, `/staff`, `/admin`, `/sign-in`, `/sign-up` set `ssr = false`. No `+page.server.ts` or form actions anywhere.

## 0006 — Community-scoped roles from day one <a id="0006"></a>
Owner's call: upfront complexity over later rework. `User.globalRole` + `CommunityMembership.role`; staff routes
carry `:communityId` in the URL so scope is explicit and enforced.

## 0007 — Docs: one README, few topic docs <a id="0007"></a>
Audience is one returning developer and maybe a friend. Entry point is the README (run, mental model, worked
examples, change map); `docs/` holds one file per topic. Docs point at code for anything the code declares.
