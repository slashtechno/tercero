# Roadmap

What to build next, and why people would use the app because of it. Not a changelog: git is the changelog.

## How this file is organised (keep it this way)
1. **Three lists only: Now, Next, Later.** No other sections except *Not doing*. Do not add a list per feature area.
2. **Size caps.** Now: at most 3 items. Next: at most 7. Later: at most 12. A full list means something must move or go.
3. **One item = one heading line plus at most 3 lines**: *What* (what users or the owner get), *Why* (the adoption or
   safety reason), *Touches* (the code areas). Detail belongs in `docs/` after it ships, not here.
4. **Order = priority.** The top item of a list is the next one to build. Items move down a list only: Later → Next → Now.
5. **When an item ships, delete it** in the same commit, and document the result in the matching `docs/` page.
   Never mark items done. Never keep history here.
6. **Rejected ideas go to *Not doing*** with one line of reason, so nobody proposes them again. Keep 10 lines at most.
7. **Owner-only chores** (accounts, keys, a first real deploy) are not features. They live in `docs/deploying.md`.

## Now
### Bulk place import
- **What:** staff import a CSV (or an OpenStreetMap extract) into a community. Rows become pending suggestions or published places.
- **Why:** a new community starts empty, and an empty map gives nobody a reason to return.
- **Touches:** `packages/core` (new import service), `/staff` route and `docs/api.md` row, a staff page.

### Search-engine visibility
- **What:** `sitemap.xml` and schema.org `LocalBusiness` data on place pages.
- **Why:** people search "quiet café near me" before they open an app. Today the pages cannot be found that way.
- **Touches:** web `+server.ts` route (skipped in the Capacitor build), place page head.

## Next
### Still accurate?
- **What:** ask a member who is at or near a place whether hours and amenities are still right. One tap to confirm.
- **Why:** stale data is why people stop trusting a directory.
- **Touches:** check-ins in `packages/core`, place page.

### Share cards
- **What:** a link to a place shows its name, photo and open state in chat apps.
- **Why:** sharing is how a local app grows.
- **Touches:** web head tags; optionally `@vercel/og`.

### Staff publish in one step
- **What:** a *Publish now* option on the suggest form for moderators and admins. It runs the same approval code.
- **Why:** adding a place today takes suggest, open the queue, approve. That is slow for the people filling a map.
- **Touches:** `packages/core` suggestions service, the suggest page.

### Close the gaps found in review
- **What:** make one-per-user caps (check-ins, photos, pending suggestions) atomic; stop serving rejected photos; keep
  the log email provider from printing addresses in production; fail the API build when `ADMIN_EMAILS` is missing.
- **Why:** each is a small race or sharp edge that a busy or hostile user can hit.
- **Touches:** `packages/core` services, `packages/db` schema, `packages/notify`, `apps/api/src/env.ts`.

### Contributor feedback
- **What:** a member sees how many of their suggestions were approved, and when one of their places is viewed or confirmed.
- **Why:** contributors keep contributing when they see the result.
- **Touches:** `/me` route, `packages/core` stats.

### Error tracking and uptime alerts
- **What:** free Sentry and a free uptime check on `/` and `/api/public/health`.
- **Why:** the owner learns about an outage before users do.
- **Touches:** a new provider file behind a typed seam; `docs/operations.md`.

### Member data export
- **What:** `/me/export` downloads a member's own data as JSON.
- **Why:** privacy promise. Delete account already exists.
- **Touches:** `/me` route, `packages/core`, `docs/api.md`.

## Later
- Content-Security-Policy, in report-only mode first (Clerk injects scripts).
- Accessibility checks in CI (`pa11y-ci`).
- A monthly restore test of the newest backup into a scratch Neon branch.
- A short privacy page (strictly necessary cookies only, no analytics).
- Rate limiting with the one free Vercel WAF rule.
- Show errors, not empty lists, when a load fails on Me → Settings and the map (they read as "nothing here"). Lists built on `PagedList` already do.
- Screen-reader labels: photo descriptions in the gallery and viewer, tab panels linked to their tabs, and a name and announced results for the location map.
- A Follow button on the community map page (today it is only on the About page, and signed-out visitors see none).
- Apply the chosen theme before first paint (a small inline script in `app.html`), so dark-mode users see no flash.
- Shorten address-search results to street and city before they fill the address field.
- Dark theme contrast: separate text colours for links and danger so small text passes 4.5:1 (one brand colour cannot be both a button fill and link text).
- Reject amenity answers that do not apply (such as purchase required on a free place) in the API, not only when reading.

## Not doing
- Per-community roles. One global role is a deliberate limit ([decisions](docs/decisions.md)).
- Paid map, analytics or email services. The cost target is $0.
