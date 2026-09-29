# Feature: places

**Owns:** `apps/api/src/features/places`, `apps/web/src/lib/features/places`, `packages/core/src/places`,
`packages/shared/src/registries/{amenities,categories}.ts`, `packages/shared/src/schemas/place.ts`.

| Aspect | Where |
|---|---|
| Fields & validation | `placeDetailsSchema` / `placePatchSchema` (shared) |
| Amenities | amenity registry → schema, `AmenityFields` (edit), `AmenityList` (show), filter chips |
| Categories | DB table seeded from `categorySeeds`; admin can add more; keep ≤ 20 for triage |
| Tags | curated in DB; members propose via suggestions, admins create |
| Listing | `placesRepo.list` — name search, category, tag, amenity `key=value`, `near=lat,lng` bbox |
| Map | Leaflet + OSM tiles, lazy-loaded (`leaflet.ts`); `PlaceMap`, `LocationPicker` |
| Status | `PUBLISHED` → `ARCHIVED` (hidden) / `CLOSED` (shown with badge) via staff |
| Creation | never direct; approved `NEW_PLACE` suggestion → `core.createPlace` (unique slug per community) |

Add an amenity: one entry in `amenities` (registry). Add an icon path in `$ui/Icon.svelte` if new.

---
## Feature doc template
```
# Feature: <name>
**Owns:** <folders>
| Aspect | Where |  ← entities, routes (by tier), UI entry points, core service
How to extend: <the one-line answer>
```
