# Features

One section per feature. Each lists where its code lives and the one-line answer to "how do I extend it".

## Places
Code: `apps/api/src/features/places`, `apps/web/src/lib/features/places`, `packages/core/src/places`,
registries `amenities.ts` / `categories.ts`, schema `place.ts`.

| Aspect | Where |
|---|---|
| Fields & validation | `placeDetailsSchema` / `placePatchSchema` |
| Amenities | registry → schema, `AmenityFields` (edit), `AmenityList` (show), filter chips, diff view |
| Categories | DB table seeded from `categorySeeds`; admins add more; keep ≤ 20 (triage choice limit) |
| Tags | curated in DB; proposed via suggestions, created by admins |
| Listing | `placesRepo.list`: name search, category, tag, amenity `key=value`, `near=lat,lng` bbox |
| Map | Leaflet + OSM tiles, lazy-loaded; `PlaceMap`, `LocationPicker` |
| Status | `PUBLISHED` → `ARCHIVED` (hidden everywhere) / `CLOSED` (hidden from lists, detail page shows a badge), staff only |
| Creation | only via approved `NEW_PLACE` suggestion → `core.createPlace` (unique slug per community) |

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

Routes: `/me/suggestions` (submit, list own, withdraw); `/staff/communities/:id/suggestions` (queue, detail,
review). Forms are route pages: `routes/c/[community]/suggest` (new place) and `…/p/[place]/suggest` (update /
report closed). Approval bumps the submitter's `trustScore`. Extend: see the README worked example.

## Images
Code: `…/features/images`, `packages/core/src/images`, `packages/storage`, schema `image.ts`.

| Step | Where |
|---|---|
| Browser resize ≤ 2048 px WebP, ≤ 3 MB | `resize.ts` |
| Upload (multipart: file, width, height, alt) | `POST /me/images/places/:placeId` → `uploadPlaceImage` |
| Server checks | magic bytes, size, dimensions, per-place cap (`imageLimits`) |
| Storage key | `places/<placeId>/<uuid>.<ext>` via `StorageProvider.put` |
| Moderation | lands `PENDING`; staff approve/reject/reorder under `/staff/…/images` |
| Deletion | always `core.deleteImage` (object, then row); place hard-delete removes objects first |
| Serving | `publicUrl(key)`; `local` provider serves via `/public/files/*` |

Providers: `local` (dev / single box) · `s3` (R2, MinIO, AWS) · `vercel-blob`. Why uploads go through the API
rather than presigned URLs: [decisions](decisions.md#0004).

## Communities
Code: `…/features/communities`, web `routes/c/[community]`, `routes/staff`, `routes/admin`.
A community is a geographic scope (center + radius) with its own places, queue and staff.

| Aspect | Where |
|---|---|
| Create / delete | global admin (`/admin/communities`); delete refused while places exist |
| Edit, members & roles | community admin: `/staff/communities/:id`, UI *Staff → community → Members* |
| Remember last visited | `features/communities/store.ts` (localStorage) |

Not built yet: nearest-community from geolocation, per-community settings.

## Favorites
Code: `…/features/favorites`, `FavoriteButton.svelte`, `/me` "Saved" tab. Private bookmarks;
`PUT/DELETE /me/favorites/:placeId`, idempotent. Reviews/ratings were left out of v1 on purpose; if added, they
get their own section and folders, not this one.
