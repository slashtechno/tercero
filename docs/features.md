# Features

One section per feature. Each lists where its code lives and the one-line answer to "how do I extend it".

## Paged lists
Every capped list returns `{ items, nextCursor }` and takes `?cursor=&limit=`. On the web, `lib/api/paged.svelte.ts`
(`Paged`) holds the items and cursor, drops stale responses, and appends on `more()`; the `$ui` `LoadMore` button
renders under the list. Add a new list by wrapping its fetch in `Paged` rather than hand-rolling a cursor.

## Places
Code: `apps/api/src/features/places`, `apps/web/src/lib/features/places`, `packages/core/src/places`,
registries `amenities.ts` / `categories.ts`, schema `place.ts`.

| Aspect | Where |
|---|---|
| Fields & validation | `placeDetailsSchema` / `placePatchSchema` |
| Amenities | registry → schema, `AmenityFields` (edit), `AmenityList` (show), filter chips, diff view |
| Categories | DB table seeded from `categorySeeds`; admins add more; keep the list short (it is a triage choice set, see [ai-triage](ai-triage.md)) |
| Tags | curated in DB; proposed via suggestions, created by admins |
| Listing | `core/places/list.ts`: full-text `q` (relevance), category, tag, amenity `key=value`, `openNow`, `near` + "Nearest first" |
| Search | Postgres generated `searchVector` + prefix matching ([decisions](decisions.md#0009)) |
| Hours | `time/hours.ts` (schema, `isOpenAt`), `HoursFields` (edit), `HoursList` (show); community timezone |
| Freshness | `verifiedAt` + check-ins ("I was here, still accurate", once/day): `Freshness.svelte`, `core/places/check-in.ts`; warns after a year |
| Place page | lightbox (`Lightbox.svelte`), directions (`directionsUrl`), share (`$lib/platform/share.ts`), "Wrong location?" → update form focused on the map |
| Map | Leaflet + OSM tiles, lazy-loaded; `PlaceMap` (markers are `L.divIcon`, popups built as DOM nodes), `LocationPicker` ("Use my location"; a new place whose pin was never moved asks for confirmation) |
| Status | `PUBLISHED` → `ARCHIVED` (hidden everywhere) / `CLOSED` (hidden from lists, detail page shows a badge), staff only |
| Creation | only via approved `NEW_PLACE` suggestion → `core.createPlace` (unique slug per community) |
| History | `PlaceEvent` rows written by core place services; staff *History* tab (`PlaceHistory.svelte`) |
| Merge | staff *Merge* tab → `core.mergePlaces`: moves photos/favorites/check-ins/suggestions, archives the duplicate, old URL redirects |
| Export | staff *Places → CSV* (`features/places/export.ts`), one column per amenity; web downloads, the native app opens the share sheet (`$lib/platform/save-file.ts`) |

Extend: add a registry entry. Nothing else.

## Suggestions
Code: `…/features/suggestions` (api, web), `packages/core/src/suggestions`, registry `suggestion-types.ts`,
schema `suggestion.ts`. The only path by which members change catalog data.

```mermaid
stateDiagram-v2
  [*] --> PENDING : member submits
  PENDING --> WITHDRAWN : owner
  PENDING --> APPROVED : staff or triage auto-apply (payload applied)
  PENDING --> REJECTED : staff or triage hard rule
```

| Type | Payload | Apply |
|---|---|---|
| `NEW_PLACE` | `placeDetailsSchema` | `createPlace`; likely duplicates shown to reviewer |
| `UPDATE_PLACE` | `placePatchSchema` (touched fields only) | `patchPlace` |
| `REPORT_CLOSED` | `{ reason }` | `setPlaceStatus('CLOSED')` |

Routes: `/me/suggestions` (submit, list own, withdraw); `/staff/suggestions` (queue with `?communityId=` filter,
detail, review, `review-batch` for multi-select approve/reject in `SuggestionQueue.svelte`). Forms are route pages: `routes/c/[community]/suggest` (new place) and `…/p/[place]/suggest` (update /
report closed); each has an optional note for moderators. Signed-out visitors get a sign-in prompt that returns them
here (`?next=`). The staff queue keeps its filter and tab in the URL (`/staff?communityId=&tab=`) and shows up to 100
items with a "more waiting" note. Approval bumps the submitter's `trustScore`. Extend: see the README worked example.

## Images
Code: `…/features/images`, `packages/core/src/images`, `packages/storage`, schema `image.ts`.

| Step | Where |
|---|---|
| Browser resize ≤ 2048 px WebP, ≤ 3 MB | `resize.ts` |
| Upload (multipart: file, width, height, alt) | `POST /me/images/places/:placeId` → `uploadPlaceImage` (record first, then file, so a stored file always has a record) |
| Server checks | magic bytes, size, dimensions, per-place cap (`imageLimits`) |
| Storage key | `places/<placeId>/<uuid>.<ext>` via `StorageProvider.put` |
| Moderation | lands `PENDING`; staff approve/reject/reorder under `/staff/images`; uploader is notified |
| Viewing | gallery → full-screen `Lightbox` (swipe, arrows, Esc) |
| Deletion | always `core.deleteImage` (object, then row); place hard-delete removes objects first |
| Serving | `publicUrl(key)`; `local` provider serves via `/public/files/*` |

Providers: `local` (dev / single box) · `s3` (R2, MinIO, AWS). Why uploads go through the API
rather than presigned URLs: [decisions](decisions.md#0004).

## Communities
Code: `…/features/communities`, web `routes/c/[community]` (list, `about`), `routes/admin`.
A community is a geographic scope (center, radius, timezone) with its own places. It carries **no permissions**
([decisions](decisions.md#0008)).

| Aspect | Where |
|---|---|
| Create / edit / delete | admin (`CommunityForm`: map-click center, radius, timezone); delete refused while places exist |
| Follow | `CommunityFollow`; `FollowButton`, followed ones listed first on the home page and in *Me → Settings* |
| About page | stats, top contributors (approved suggestions, 90 days), activity feed (from `PlaceEvent`); both show **public names** only and skip members with `publicCredit` off (*Me → Settings*, `ProfileSettings.svelte`) |
| Nearest | home *Find places near me* → `nearestCommunity()` (inside a radius first, else closest) |
| Remember last visited | `features/communities/store.ts`; auto-opens once per app session |

Not built yet: per-community settings.

## Notifications
Code: `packages/core/src/notifications`, `packages/notify` (email seam), registry `notification-kinds.ts`,
web `features/notifications`.

| Aspect | Where |
|---|---|
| Kinds + wording | `notification-kinds.ts` (payload schema + `renderNotification`, shared by inbox and email) |
| Sent when | suggestion reviewed, photo reviewed (`notify()` in core; never to yourself) |
| Inbox | *Me → Inbox*, unread dot on the *Me* tab (refreshed on sign-in and app focus); tapping a notification marks it read |
| Email | `EMAIL_PROVIDER=log` (dev) or `resend`; users opt out in *Me → Settings* |
| Push | not built; see [decisions](decisions.md#0011) |

Extend: add a kind to the registry, call `notify()` where it happens.

## Favorites
Code: `…/features/favorites`, `FavoriteButton.svelte`, `/me` "Saved" tab. Private bookmarks;
`PUT/DELETE /me/favorites/:placeId`, idempotent. Reviews/ratings were left out of v1 on purpose; if added, they
get their own section and folders, not this one.
