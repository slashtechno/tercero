# Places, communities and freshness

A **community** is a city or region; on screen it is called a city. A **place** belongs to one community and one category. This page covers what a
place holds, what readers see, and what else changes when a place changes.

## What users see
- **City page** (`/c/:slug`): a map and a list. The name of the city at the top opens a list of the others
  (`CitySwitcher`). On a phone the map fills the screen, with search and filters above it and *Add a place* and *List of N* below;
  `?view=list` swaps it for the list. From `lg` up both show side by side, and pointing at a row marks its pin.
  Filters offer only what would find something there (`filterOptions`, `packages/core/src/places/filter-options.ts`).
  Filters and the view live in the URL.
- **Map** (`PlaceMap`): each place is a pin with its category pictogram (`MapPin`). Close pins merge into numbered clusters
  (`leaflet.markercluster`, inside the Leaflet provider only). The map has its own data: `GET …/pins` returns every place
  matching the current filters as `{id, slug, name, lat, lng, category}`, up to `MAX_PINS` (`packages/core/src/places/list.ts`);
  past that the response says `truncated` and the map asks the person to narrow the search. The list is paged separately.
  Tapping a pin marks it and opens a preview card; the map moves only when the card would cover the pin
  (`MapView.reveal`). The close button, Escape or a tap on empty map closes it. Going to
  a place and back keeps the map's view and the open card (SvelteKit `snapshot` in the city page). The base map is
  inverted in dark mode (`app.css`). Touch screens hide Leaflet's zoom buttons. Pin responses over 100 KB are not kept for offline use
  (`offline-cache.ts`).
- **Opening the app:** the tabs are *Places*, *Saved*, *You* and, for staff, *Staff*. *Places* always opens
  the last city the person looked at, signed in or not. It is saved in a cookie (`features/communities/home.ts`);
  `hooks.server.ts` reads it to redirect a full page load of `/`, and `routes/+page.ts` does the same inside the app.
  Without the cookie, `/` is the landing page and *Places* opens `/explore` (*Choose a city*). With exactly one city, `/explore` goes straight
  to it. The mobile app has no landing page and opens `/explore`.
- **Landing page** (`/` and `/welcome`): shows four well-documented places of the city with the most published places
  (`loadLanding`), then the largest cities. It is not a setting, so the city can change as data grows. Cities with no
  places are still listed, and their page invites the first one. If the API is down the page still renders, without the places.
- **List row:** the category pictogram, the name, when it closes or opens next, up to three facts, and the distance.
- **Place page:** what is known, one row per topic. It also has a still map with one pin, photos, hours,
  directions, share, favorite, *Suggest a change* and *Report closed*. Hours show grouped ("Mon–Fri 8 AM–6 PM"), with
  holiday exceptions.
- **Freshness:** "Verified 3 months ago" and "confirmed by N people recently". Past a year it warns that details may be
  out of date. *I was here, still accurate* is a one-tap check-in. It is limited to once per window per place.
- **City About page:** follow button, stats, and a public activity feed.
- **Status badges:** a `CLOSED` place stays reachable with a badge but leaves lists. An `ARCHIVED` place is hidden.
- **Staff** (*Staff → Places*): find a place by name, status, category or tag, then see its details, photos, suggestions
  and history, or merge it. Moderators also get *Edit as staff* on the public page. *CSV* exports the community.
- **Admin → Cities** lists the ones with work waiting first. Each shows its places and what they are missing: hours, an
  address, or a confirmation in the last year.

## How it works
- **Fields.** A place has fixed columns (name, address, location, hours, website, phone, tags) and an `attributes`
  object of **facts**. `packages/shared/src/registries/fact-defs.ts` lists them by topic, and drives validation, the edit
  form, the place page, the filters, the suggestion diff and the CSV columns. A fact is true or unknown. One with a `no` in the
  list ("No Wi-Fi") can also be false; for the others a stored false reads as unknown. Each
  topic also has one note, in people's own words ("2 hour limit"). Only facts can be filtered on.
- **Categories** are database rows. A new database starts with the ones in `registries/categories.ts`; from then on admins manage them in *Admin → Categories and tags*. A rename keeps the slug, so links
  and stored suggestions keep working.
- **Location.** The pin is the location, and the address describes it. In the form, one search (business name, address
  or city) or a tap on the map moves the pin, and the address is looked up from there (`LocationPicker`, `lib/map`).
  *Edit address* corrects it, for example to add a floor; moving the pin more than a few steps looks it up again. When nothing is
  found, the old text stays and opens for editing. The address is stored, so
  pages, search and the CSV need no lookup. `bun run db:doctor` counts published places without one.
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
- **Favorites and follows** are plain rows (`PUT`/`DELETE`), listed under *Saved* and ordering the home page.

## What it touches
- A change to `fact-defs.ts` changes every screen above and the CSV. Removing an entry hides old stored values;
  nothing is deleted.
- Deleting a community is refused while it has places. Deleting a place (admin only) removes its photos, history,
  check-ins and favorites.
- Approved suggestions create and edit places ([suggestions-and-review](suggestions-and-review.md)).
- `verifiedAt` changes on approved edits, staff edits and check-ins, and drives the freshness label.

## Change it
- **Add or change a fact:** edit `fact-defs.ts`. A `quick` fact also needs its icon name in `registries/icons.ts` and the Lucide component in `apps/web/src/lib/ui/icons.ts`. No migration.
- **Add a real column:** `schema.prisma` + migration, then `placeDetailsSchema`, `toDetails` in
  `packages/core/src/places/details.ts` (so history sees it), `serializePlace`, and the CSV in
  `apps/api/src/features/places/export.ts`.
- **Change the list or filters:** `places/list.ts` (server), `PlaceFilters.svelte` (web).
