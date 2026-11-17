# Places, communities and freshness

A **community** is a city or region. A **place** belongs to one community and one category. This page covers what a
place holds, what readers see, and what else changes when a place changes.

## What users see
- **Explore:** a map and a list for the chosen community. One search field, one row of category chips, and a *Filters*
  sheet (open now, free, nearest first, quick amenity chips such as Wi-Fi or outlets). Filters live in the URL.
- **Opening the app:** `/explore` opens a community once per session. It uses the last community this browser
  opened (saved in the browser, so it is the same signed in or out, and not tied to an account). Otherwise it follows
  `EXPLORE_START` in `apps/web/src/lib/features/communities/store.ts`: `biggest` (default) opens the community with the
  most places; `nearest` asks for the user's location first. It shows the community list instead when no community has
  places, or when the user comes back to it from a community page's back button. With no communities at all, it shows
  "No communities yet". Users can still sort by distance with the *nearest first* filter.
- **List row:** a coloured category tile, the name, open or closed now, up to three facts, and the distance.
- **Place page:** key facts first, then groups of details that open on demand. It also has the map, photos, hours,
  directions, share, favorite, *Suggest a change* and *Report closed*. Hours show grouped ("Mon–Fri 08:00–18:00"), with
  holiday exceptions. Fields marked members-only (the Wi-Fi password) show only to signed-in users.
- **Freshness:** "Verified 3 months ago" and "confirmed by N people recently". Past a year it warns that details may be
  out of date. *I was here, still accurate* is a one-tap check-in. It is limited to once per window per place.
- **Community About page:** follow button, stats, and a public activity feed.
- **Status badges:** a `CLOSED` place stays reachable with a badge but leaves lists. An `ARCHIVED` place is hidden.
- **Staff** (*Staff → Places*): search a place, then *Edit*, *History* or *Merge*. *CSV* exports the community.

## How it works
- **Fields.** A place has fixed columns (name, address, location, hours, website, phone, tags) and an `attributes`
  object for amenities. Amenities come from `packages/shared/src/registries/amenity-defs.ts`. That one file drives
  validation, the edit form, the place page, the filter chips, the suggestion diff and the CSV columns. A field can
  `require` a parent field, be `members`-only (the API removes it for signed-out callers in `serializePlace`), or be
  a `quick` filter chip.
- **Categories** are database rows, seeded from `registries/categories.ts`. Admins add more in *Admin → Taxonomy*.
- **Hours** are weekly intervals read in the community's time zone, plus `exceptions` (date ranges that replace the
  weekly hours; empty means closed). `null` means unknown, which "open now" treats as not open. Logic:
  `packages/shared/src/time/hours.ts`. Saving drops exceptions that already ended. When exceptions overlap, the last one
  in the list wins. The form edits the week as rows of days (`hours-rows.ts`); a day in no row is closed.
- **Search and lists** (`packages/core/src/places/list.ts`): `q` uses a generated Postgres `tsvector` column with
  prefix matching and accent folding. Sort is name by default, relevance with `q`, distance with `near`. Pages use
  keyset cursors, so inserts between pages never skip or repeat a row.
- **Status.** `PUBLISHED`, `CLOSED`, `ARCHIVED`; staff move a place between them. Every change writes a `PlaceEvent`
  (created, updated with before/after, status changed, merged). Staff see them under *History*, and the About page shows
  the public ones.
- **Merge.** Staff merge a duplicate into the place that stays. Photos, favorites, check-ins, suggestions and tags move
  over. The duplicate becomes `ARCHIVED` with `mergedIntoId` set, and its old URL redirects. A merged place is final:
  `assertNotMerged` blocks edits, status changes, further merges, suggestions and photos on it.
- **Check-in** (`packages/core/src/places/check-in.ts`): stores a row and sets `verifiedAt`. `CHECK_IN_WINDOW_HOURS`
  and `CHECK_IN_RECENT_DAYS` set the limits. Only `PUBLISHED` places accept one.
- **Favorites and follows** are plain rows (`PUT`/`DELETE`), listed under *Me → Saved* and ordering the home page.

## What it touches
- An answer that does not apply (`requires`, `hiddenWhen`) is dropped on write and on read, so it is never stored or shown.
- A change to `amenity-defs.ts` changes every screen above and the CSV. Removing an entry hides old stored values;
  nothing is deleted.
- Deleting a community is refused while it has places. Deleting a place (admin only) removes its photos, history,
  check-ins and favorites.
- Approved suggestions create and edit places ([suggestions-and-review](suggestions-and-review.md)).
- `verifiedAt` changes on approved edits, staff edits and check-ins, and drives the freshness label.

## Change it
- **Add or change an amenity:** edit `amenity-defs.ts`. Add an icon name in `registries/icons.ts` and its Lucide component in `apps/web/src/lib/ui/icons.ts` if needed. No migration.
- **Add a real column:** `schema.prisma` + migration, then `placeDetailsSchema`, `toDetails` in
  `packages/core/src/places/details.ts` (so history sees it), `serializePlace`, and the CSV in
  `apps/api/src/features/places/export.ts`.
- **Change the list or filters:** `places/list.ts` (server), `PlaceFilters.svelte` (web).
