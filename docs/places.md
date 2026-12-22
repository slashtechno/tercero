# Places, communities and freshness

A **community** is a city or region; on screen it is called a city. A **place** belongs to one community and one category. This page covers what a
place holds, what readers see, and what else changes when a place changes.

## What users see
- **Map** (`/map`, the *Places* tab): every place in every city on one map, and a list of the ones the map shows
  (`features/map/MapScreen.svelte`). Moving the map changes the list; a filter never moves the map. When nothing matches
  in view, the list offers the nearest matches, or without a filter the nearest cities. Typing the name of a city offers to move the
  map there. *Near me* on the landing page (`/map?near=me`) and *Show my location* do the same thing: the map fits
  the person and the closest places (`areaAround`), and the list is then ordered by distance from the person. On a phone the map fills the screen and `?view=list` swaps it
  for the list. From `lg` up both show side by side, and pointing at a row marks its pin. Filters offer only what would
  find something (`filterOptions`, `packages/core/src/places/filter-options.ts`).
- **City** (`/c/:slug`): a page about one city: description, follow button, its places on a map and in a list, and a public feed of
  recent changes. The map there is a still picture (`StillMap`); tapping it opens the real map at the city. This is the page people share and search engines list, so the server sends
  the places in the HTML. There is no current city: a city is something to read about, not a mode the app is in.
- **Where the map opens:** `/map` opens where this browser last looked (`features/map/last-view.ts`), else on the last
  city, else on the city with the most places. Going to a place and back keeps the view and the open card (SvelteKit
  `snapshot`).
- **Pins** (`PlaceMap`): each place is a pin with its category's pictogram and colour (`MapPin`, `categoryColor`). Close pins merge into numbered clusters
  (`leaflet.markercluster`, inside the Leaflet provider only). Tapping a pin opens a preview card; the map moves only when
  the card would cover the pin (`MapView.reveal`). The close button, Escape or a tap on empty map closes it. The base map
  is inverted in dark mode (`app.css`). Touch screens hide Leaflet's zoom buttons.
- **Opening the app:** the tabs are *Places*, *Saved*, *You* and, for staff, *Staff*. A browser that has looked at a city
  has a cookie (`features/communities/home.ts`), and `/` then leads to `/map`: `hooks.server.ts` redirects a full page
  load, `routes/+page.ts` does it inside the app. The mobile app has no landing page.
- **Landing page** (`/` for new visitors, and `/welcome`): what the app is for, one search, and four well-documented places
  of the city with the most published places (`loadLanding`). It is not a setting, so the city can change as data grows. If
  the API is down the page still renders, without the places.
- **Add a place** (`/add`): needs only a location, a name and a category. Picking a search result fills in the address and
  the name. A listed place with a similar name near the pin shows as soon as both are known. Everything else is a row that
  opens to edit it. Changing a place uses the same form (`PlaceForm`). The pin decides the city, and with it the time zone of the hours. Outside every city the form says so and does not send.
- **List row:** a photo, or a tile in the category's colour with its pictogram, the name, when it closes or opens next, up to three facts, and the distance.
- **Place page:** what is known, one row per topic. It also has a still map with one pin, photos, hours,
  directions, share, favorite, *Suggest a change* and *Report closed*. Hours show grouped ("Mon–Fri 8 AM–6 PM"), with
  holiday exceptions.
- **Footer** (`AppFooter`): every page except the full-screen map says where the information comes from.
- **Freshness:** "Last confirmed 3 months ago" and "by N people recently". Past a year it warns that details may be
  out of date. *I was here, still accurate* is a one-tap check-in. It is limited to once per window per place.
- **Status badges:** a `CLOSED` place stays reachable with a badge but leaves lists. An `ARCHIVED` place is hidden.
- **Staff** (*Staff → Places*): find a place by name, status, category or tag, then read its details, changes, suggestions
  and photos. The page opens for reading; *Edit* is a button, and closing, archiving and merging are in its menu. Moderators also get *Edit as staff* on the public page. *CSV* exports the community.
- **Admin → Cities** lists the ones with work waiting first. Each shows its places and what they are missing: hours, an
  address, or a confirmation in the last year.

## How it works
- **Fields.** A place has fixed columns (name, address, location, hours, website, phone, tags) and an `attributes`
  object of **facts**. `packages/shared/src/registries/fact-defs.ts` lists them by topic, and drives validation, the edit
  form, the place page, the filters, the suggestion diff and the CSV columns. A fact is true or unknown. One with a `no` in the
  list ("No Wi-Fi") can also be false; for the others a stored false reads as unknown. A fact marked
  `opinion` ("Quiet") is a matter of taste, and shows like any other. "It depends" goes in the note. Each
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
- **List and pins.** The map loads every match for the filters once, as light pins (`GET /public/places/pins`, up to
  `MAX_PINS`; past that the response says `truncated`). The list asks for the area on screen (`within`), page by page. The
  filters are in the URL. The map's position is not, because each pan would load the page again. Answers for an area are not
  kept for offline use (`offline-cache.ts`).
- **Search and lists** (`packages/core/src/places/list.ts`): *Open now* reads each place in its own city's time zone. `q` uses a generated Postgres `tsvector` column with
  prefix matching and accent folding. Sort is name by default, relevance with `q`, distance with `near`. Pages use
  keyset cursors, so inserts between pages never skip or repeat a row.
- **Status.** `PUBLISHED`, `CLOSED`, `ARCHIVED`; staff move a place between them. Every change writes a `PlaceEvent`
  (created, updated with before/after, status changed, merged). Staff see them under *Changes*, and the city page shows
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
- **Change the list or filters:** `places/list.ts` (server), `features/map/filters.ts` and `PlaceFilters.svelte` (web).
