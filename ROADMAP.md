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
7. **Owner-only chores** (accounts, keys, a first real deploy) are not features. Their steps live in `docs/deploying.md`.
   List one here only when it must happen before launch.

## Now
### Bulk place import
- **What:** staff import a CSV (or an OpenStreetMap extract) into a city. Rows become pending suggestions or published places.
- **Why:** a new city starts empty, and an empty map gives nobody a reason to return.
- **Touches:** `packages/core` (new import service), `/staff` route and `docs/api.md` row, a staff page.

## Next
### Ask nearby members to confirm
- **What:** when a member is at or near a place, ask whether the hours and facts are still right. Today they must open the place and tap *Confirm*.
- **Why:** stale data is why people stop trusting a directory. A prompt gets far more confirmations than a button nobody notices.
- **Touches:** place page, `lib/platform` location, `packages/core` check-ins.

### Data checks in Admin
- **What:** *Admin → Maintenance* shows the failing `db:doctor` checks, each with a link to the places or people it is about.
- **Why:** they need a terminal and the production database URL today, and an admin should need neither.
- **Touches:** move `tools/db-doctor/src/checks.ts` to `packages/core`; the CLI keeps using the same list.

### Contributor feedback
- **What:** a member sees how many of their suggestions were approved, and when one of their places is viewed or confirmed.
- **Why:** contributors keep contributing when they see the result.
- **Touches:** `/me` route, `packages/core` stats.

### Error tracking and uptime alerts
- **What:** a short error code that a user can quote and the log contains, free Sentry, and a free uptime check on `/` and `/api/public/health`.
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
- A short privacy page (strictly necessary cookies only, anonymous page counts).
- Screen-reader labels: photo descriptions in the gallery and viewer, and a name and announced results for the location map.

## Not doing
- An automated moderator that adds cities. Each city needs places and someone to look after it, so a person decides.
- Roles per city. One global role is a deliberate limit ([decisions](docs/decisions.md)).
- Paid map, analytics or email services. The cost target is $0.
