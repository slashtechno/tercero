# Features

One section per feature: code location and how to extend it.

## Paged lists
Every capped list returns `{ items, nextCursor }` and takes `?cursor=&limit=`. On the web, `Paged` (`lib/api/paged.svelte.ts`) holds the items and
the cursor. It drops stale responses and appends items on `more()`. The `LoadMore` (`$ui`) button sits below the list. To add a list, wrap its fetch in `Paged`.

## Places
Code: `apps/api/src/features/places`, `apps/web/src/lib/features/places`, `packages/core/src/places`,
registries `amenities.ts` / `categories.ts`, schema `place.ts`.

| Aspect | Where |
|---|---|
| Fields & validation | `placeDetailsSchema` / `placePatchSchema` |
| Amenities | registry → schema, `AmenityFields` (edit), `AmenityList` (show), filter chips, diff view |
| Amenity fields | price level, purchase required, locally owned, Wi-Fi (members-only password), restrooms (count, gender-neutral, cleanliness), step-free entrance, ramp, bike parking, car parking (time limit, enforcement), indoor/outdoor, noise, lighting, natural light, live music, family friendly, worth many visits |
| Field rules | `requires` shows a child field only when its parent has a value; members-only fields go to signed-in users only |
| Categories | DB table from `categorySeeds` (trail and trailhead, courts and fields); admins add more; keep it short (see [ai-triage](ai-triage.md)) |
| Listing | `core/places/list.ts`: full-text `q`, category, tag, amenity `key=value`, `openNow`, `near` + "Nearest first" |
| Search | Postgres `searchVector` + prefix matching ([decisions](decisions.md#0009)) |
| Hours | `time/hours.ts` (`isOpenAt`), `HoursFields`, `HoursList`; community timezone; a date-range exception replaces the weekly hours for holidays, events and seasonal closures; no recurring rules |
| Freshness | `verifiedAt` + a check-in ("I was here, still accurate", once/day) in `Freshness.svelte`; warns after a year |
| List screen | one search field, one category row, a Filters sheet: open now, free, nearest first, quick amenity chips |
| Place page | key facts first, then groups that open on demand; lightbox, directions, share, "Wrong location?" → map-focused update form |
| Map | seam in `lib/map` (Leaflet, lazy-loaded); tiles come from `PUBLIC_MAP_TILE_URL` (default: public OSM, light use only); `PlaceMap`, `LocationPicker` ("Use my location"; an unmoved pin on a new place asks first) |
| Status | `PUBLISHED` → `ARCHIVED` (hidden everywhere) / `CLOSED` (hidden from lists, page shows a badge), staff only |
| Creation | approved `NEW_PLACE` suggestion only → `core.createPlace` |
| History | `PlaceEvent` rows; staff *History* tab |
| Merge | staff *Merge* tab → `core.mergePlaces`: moves photos/favorites/check-ins/suggestions, archives the duplicate, old URL redirects |
| Export | staff *Places → CSV* (`features/places/export.ts`), one column per amenity; the web downloads, the app shares |

Extend: add a registry entry.

## Suggestions
Code: `…/features/suggestions` (api, web), `packages/core/src/suggestions`, registry `suggestion-types.ts`,
schema `suggestion.ts`. Members change catalog data only this way.

```mermaid
stateDiagram-v2
  [*] --> PENDING : member submits
  PENDING --> WITHDRAWN : owner
  PENDING --> APPROVED : staff or triage auto-apply (payload applied)
  PENDING --> REJECTED : staff or triage hard rule
```

| Type | Payload | Apply |
|---|---|---|
| `NEW_PLACE` | `placeDetailsSchema` | `createPlace`; reviewer sees likely duplicates |
| `UPDATE_PLACE` | `placePatchSchema` (touched fields only) | `patchPlace` |
| `REPORT_CLOSED` | `{ reason }` | `setPlaceStatus('CLOSED')` |

Routes: `/me/suggestions` (submit, list own, withdraw); `/staff/suggestions` (queue with `?communityId=` filter, review,
`review-batch` in `SuggestionQueue.svelte`). Forms are route pages: `routes/c/[community]/suggest` (new place) and
`…/p/[place]/suggest` (update / report closed). Each form has an optional note for moderators. A signed-out visitor
gets a sign-in prompt (`?next=`). The queue keeps its filter and tab in the URL (`/staff?communityId=&tab=`), shows up
to 100 items, then a "more waiting" note. Approval raises the submitter's `trustScore`. Extend: see the README.

## Images
Code: `…/features/images`, `packages/core/src/images`, `packages/storage`, schema `image.ts`.

| Step | Where |
|---|---|
| Browser resize ≤ 2048 px WebP, ≤ 3 MB | `resize.ts` |
| Upload (multipart: file, width, height, alt) | `POST /me/images/places/:placeId` → `uploadPlaceImage` |
| Server checks | magic bytes, size, dimensions, per-place cap (`imageLimits`) |
| Storage key | `places/<placeId>/<uuid>.<ext>` via `StorageProvider.put` |
| Moderation | the image lands `PENDING`; staff approve/reject/reorder under `/staff/images`; the uploader gets a notice |
| Viewing | gallery → full-screen `Lightbox` (swipe, arrows, Esc) |
| Deletion | always `core.deleteImage` (object, then row); place hard-delete removes objects first |
| Serving | `publicUrl(key)`; `local` provider serves via `/public/files/*` |

Providers: `local` (dev) · `s3` (Garage, R2, B2, MinIO, AWS). Uploads go through the API, not presigned URLs:
[decisions](decisions.md#0004).

## Communities
Code: `…/features/communities`, web `routes/c/[community]` (list, `about`), `routes/admin`.
A community is a geographic scope (center, radius, timezone) with its own places. It has **no permissions**
([decisions](decisions.md#0008)).

| Aspect | Where |
|---|---|
| Create / edit / delete | admin (`CommunityForm`: map-click center, radius, timezone); delete refused while places exist |
| Follow | `CommunityFollow`; `FollowButton` on the About page; followed communities come first on the home page and in *Me → Settings* |
| About page | follows, stats, top contributors (approved suggestions, 90 days), activity feed (`PlaceEvent`); both show **public names** only and skip members with `publicCredit` off |
| Nearest | home *Find places near me* → `nearestCommunity()` (in a radius first, else closest) |
| Remember last visited | `features/communities/store.ts`; opens once per app session |

Not built yet: per-community settings.

## Notifications
Code: `packages/core/src/notifications`, `packages/notify` (email seam), registry `notification-kinds.ts`,
web `features/notifications`.

| Aspect | Where |
|---|---|
| Kinds + wording | `notification-kinds.ts` (payload schema + `renderNotification`) |
| Sent when | a suggestion or a photo is reviewed (`notify()`; never to yourself) |
| Inbox | *Me → Inbox*, unread dot on the *Me* tab (refreshed on sign-in and app focus); a tap marks it read |
| Email | `EMAIL_PROVIDER=log` (dev) or `resend`; users opt out in *Me → Settings* |
| Push | not built; see [decisions](decisions.md#0011) |

Extend: add a kind to the registry and call `notify()`.

## Favorites
Code: `…/features/favorites`, `FavoriteButton.svelte`, `/me` "Saved" tab. Private bookmarks;
`PUT/DELETE /me/favorites/:placeId`, idempotent. Reviews and ratings stay out of v1: they need their own section.
