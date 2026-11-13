# Places, communities and freshness

This page answers what a place and a community hold, how a place changes status, and how the app decides what is open, fresh and searchable.

## What a place has

A place belongs to one community and one category. It has a name, description, address, a location (lat/lng), website, phone, tags, amenities, and weekly opening hours. A slug is unique inside its community (`@@unique([communityId, slug])` in `packages/db/prisma/schema.prisma`). The write shapes are `placeDetailsSchema` and `placePatchSchema` in `packages/shared/src/schemas/place.ts`.

The amenity list lives in `packages/shared/src/registries/amenity-defs.ts`, grouped as cost, facilities, access and vibe. Read that file instead of any copy. Three entry flags change behaviour (decision 0016):

- `requires` shows and keeps a child field only while the parent field has a value.
- `visibility: 'members'` keeps the value out of the response for signed-out callers. `serializePlace` (`apps/api/src/features/places/serialize.ts`) does this on the server, because a hidden form field still travels in JSON.
- `quick: true` turns a yes/no field into a one-tap chip in the list filters.

An unknown category or tag on write fails with `INVALID` and names what was missing.

## Categories

Categories are database rows seeded from `packages/shared/src/registries/categories.ts`. An admin can add more at runtime, so no code depends on one category. The list stays short because the triage classifier offers every category as a choice.

## Communities and their scope

A community is a geographic scope: a center (`lat`, `lng`), a `radiusKm` (default 25) and an IANA `timezone` (default UTC) that opening hours are read in. `nearestCommunity()` in `packages/shared/src/geo/distance.ts` picks the community whose circle contains a point, or the closest one when none does.

A community carries no permissions (decision 0008). Following one only marks it as one of "my cities".

## Status values

| Status | What a reader sees |
|---|---|
| `PUBLISHED` | In lists and on the page |
| `CLOSED` | Hidden from lists; the page still opens with a badge |
| `ARCHIVED` | Hidden everywhere; the page answers 404 |

Statuses move freely between the three, and staff change them. Each change writes a `STATUS_CHANGED` event.

## Merge

Staff merge a duplicate (`sourceId`) into the place that stays (`targetId`). Both must be in the same community, and the target cannot be archived. The source gets `mergedIntoId`, turns `ARCHIVED`, and hands its photos, favorites, check-ins, suggestions and tags to the target. An old link answers 404 with `movedTo` set to the new slug, so the web page can redirect.

A merged place is final (decision 0023). `assertNotMerged` in `packages/core/src/places/service.ts` blocks edits, status changes, a second merge, and new suggestions or photos; the answer is 409 "This place was merged into another place". A merged place also cannot be the target of another merge.

## Opening hours

`Place.hours` is weekly hours read in the community timezone. `null` means unknown, which is not the same as closed: `isOpenAt` returns `null` there. The rules are in `packages/shared/src/time/hours.ts`.

- Each weekday maps to up to three intervals. An interval whose `close` is at or before its `open` runs past midnight. `00:00–00:00` means open 24 hours, and an empty list means closed that day.
- `exceptions` are date ranges: `from`, `to` (local dates, both ends included), `intervals` (empty means closed) and a short note. An exception replaces the weekly hours for those dates, so holidays, one-off events and seasonal closures use one concept (decision 0017). There are at most 40 exceptions with three intervals each. Recurring rules are not supported, so an editor adds the dates each year.
- Saving the hours drops exceptions that have ended, so old holidays do not pile up.
- `groupHours` and `formatHours` give the reader text such as "Mon–Fri 08:00–18:00", "Sat–Sun Closed" or "Open 24 hours".

Invalid stored JSON parses to unknown instead of breaking the page.

## Search and filters

Listing is `listPlaces` in `packages/core/src/places/list.ts`. The query takes `q`, `category`, `tag`, `amenity` (`wifi=true`, `price=free`, checked against the registry), `near=lat,lng`, `sort`, `openNow=true`, `cursor` and `limit`.

- Search uses a generated Postgres `tsvector` column, weighted name > description > address, with prefix matching, folded accents on both sides and a GIN index (decision 0009). It is the app's one raw query.
- `sort=name` is the default without `q`. `sort=relevance` (default with `q`) and `sort=distance` (needs `near`) rank matches in memory and page with a keyset cursor. Cost grows with the number of matches for one request.
- `openNow=true` drops places whose hours are unknown.
- Every mode pages with a keyset cursor, so a place added or deleted between two pages neither skips nor repeats a row.
- A filter that names an amenity the registry does not allow, or a malformed cursor, fails validation rather than being ignored.

The list screen has one search field, one row of category tabs and a Filters sheet holding open now, amenity chips and nearest first. The page keeps that state in the URL.

## Freshness and check-ins

`verifiedAt` is the last time a human confirmed the data: an approved change, a staff edit, or a check-in. `Freshness.svelte` shows the place as verified, or "Not verified yet", warns that details may be out of date past 365 days, and adds "confirmed by N people recently".

- The button "I was here, still accurate" posts a check-in to `/me/places/:placeId/check-ins`.
- One check-in is allowed per user per place per 20 hours. A second one answers 409, and the button stops offering.
- "Recently" counts check-ins from the last 90 days.
- Checking in on a place that is not `PUBLISHED` answers 404.
- A signed-out reader gets "Sign in to confirm".

## Favorites and follows

Favorites are private bookmarks: `PUT` and `DELETE /me/favorites/:placeId`, both idempotent. `/me/favorites` lists them newest first and skips places that are no longer `PUBLISHED`. A place page tells a signed-in reader whether they saved it.

`PUT` and `DELETE /me/communities/:communityId/follow` follow and unfollow a community. Followed communities come first on the home page. Following gives no extra powers.

## History and activity

`PlaceEvent` is the audit log: `CREATED`, `UPDATED` (before and after of the fields that changed), `STATUS_CHANGED` and `MERGED`. Only `packages/core/src/places` services write it, and each row points at the acting user and, when an approved suggestion caused the change, at that suggestion (decision 0010). Staff read it under `/staff/places/:id/history`.

The community About page shows the same events as an activity feed at `/public/communities/:slug/activity`. It credits the submitter by public name only, and skips members who turned public credit off or deleted their account.

## CSV export

`GET /staff/places/export.csv?communityId=…` builds the file with `placesCsv` (`apps/api/src/features/places/export.ts`) and names it `<community-slug>-places.csv`. It holds catalog data only: the place columns, hours as text, and one column per amenity from the registry. Unpublished places are included. The web downloads the file; the app shares it.

## Add a field

For an amenity, add one entry to `packages/shared/src/registries/amenity-defs.ts`. It then appears in `Place.attributes` validation, the suggestion diff, the place page, the edit form and the list filters, and nothing else needs a change. Delete an entry and stored values for it are ignored.

For a column of its own, add it to `packages/db/prisma/schema.prisma`, then carry it through `placeDetailsSchema`, `toDetails` (`packages/core/src/places/details.ts`) so the history diff sees it, and `serializePlace`. Add the column to the export in `export.ts` if staff should see it in the CSV. Migrations run with the deploy, so no manual SQL is needed.
