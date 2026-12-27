# Places, cities and freshness

A **city** can also be a region. The code and the API call it `Community`; people only ever read "city". A **place** has one category, and belongs to the city its pin is in. This page covers what a
place holds, what readers see, and what else changes when a place changes.

## What users see
- **City** (`/c/:slug`, the *Places* tab): the main screen (`features/map/CityScreen.svelte`). It lists the city's places beside a
  map. The address holds the city and the filters. The list is
  always this city's. When the person moves the map to another city, or taps a pin there, the page becomes that city and the map stays put (`openInPlace`). The city in the middle of the map counts. When the middle is in none, the open city stays until it is off screen, and then the closest one on screen opens (`cityInSight`, `features/map/area.ts`). The page scrolls the list, and the search and the map stay in place. The map also shows the pins of other cities, and *In other cities* links the
  closest ones with a match when this city has none. The server sends the places in the HTML, for search engines. On a phone the map
  fills the screen and `?view=list` swaps it for the list. From `lg` up both show side by side, and pointing at a row marks
  its pin. *Filters*, beside the search, opens a sheet and shows how many are on. They offer only what some place in this city has (`filterOptions`, `packages/core/src/places/filter-options.ts`).
  When nothing matches, the screen names the closest city that has a match. *Add a place* is at the end of the list, and where nothing is found.
- **Choosing a city** (`CityChooser`, on the landing page and behind the city's name): the cities with the most places. When there are more, a search box finds the rest and a line says how many are shown.
- **Asking for a city** (a dialog, `CityRequest`, with the link `/request-city` to share. It is open while the address has `?request-city`. In the app it opens from under the list of cities, where a search finds nothing in any city, and from *Add a place* outside every city): someone signs in, searches for a city and taps it. One that is
  here already opens. *Admin → Cities* lists what people asked for, most wanted first; *Add* opens the form with the name and the centre filled in, and *Dismiss* deletes the
  requests. When a saved city covers a request, the request is deleted and the member gets a [message](email.md) (`packages/core/src/communities/requests.ts`).
- **Changing city:** move the map there, tap a pin there, press the city's name and choose one, type its name in the search, or use *Near me* on the landing page or
  *Show my location* on the map. The last two open the closest city that has places (`features/map/near-me.svelte.ts`) and then
  sort by distance. The exact position stays on the device; the API gets it rounded to about 100 m.
- **Back from a place** keeps the list, how far it was scrolled, the map's view and the open card (SvelteKit `snapshot`).
- **Pins** (`PlaceMap`): each place is a pin with its category's pictogram and colour (`MapPin`). Close pins merge into numbered clusters
  (`leaflet.markercluster`, inside the Leaflet provider only). Tapping a pin opens a preview card; the map moves only when
  the card would cover the pin (`MapView.reveal`). The close button, Escape or a tap on empty map closes it. The base map
  is inverted in dark mode (`app.css`). Touch screens hide Leaflet's zoom buttons.
- **Opening the app:** the tabs are *Places*, *Saved*, *You*, for staff *Staff*, and *Install* where the browser can ([mobile](mobile.md)). Three addresses decide where people land:
  - `/c` opens the **last city**: the one whose map and list were last on screen in this browser (`features/communities/home.ts`). Opening a single place does not change it. With no
    last city it opens the landing page. The *Places* tab, the logo and the installed app all lead to `/c`.
  - `/` is the landing page. For someone signed in, the server sends it on to `/c` (`hooks.server.ts`, from a cookie that only says "signed in").
    A link inside the app does not ask the server, so never link to `/`.
  - `/about` always shows the landing page. *About* in the footer leads here.
- **Landing page** (`/` and `/about`): what the app is for, *Near me*, the cities, and five recently confirmed places: the last one of each city, biggest city first. The app never guesses a
  city, so `/add` also leads here when none is known. If the API is down the page still opens, without the cities.
- **Add a place** (`/add`): needs only a location, a name and a category. Picking a search result fills in the address and
  the name. A listed place with a similar name near the pin shows as soon as both are known. Everything else is a row that
  opens to edit it. Changing a place uses the same form (`PlaceForm`). The pin decides the city, and with it the time zone of the hours. A new place outside every city cannot be sent, and the form says so.
- **List row:** a photo, or a tile in the category's colour with its pictogram, the name, when it closes or opens next, up to three facts, and the distance.
- **Place page:** what is known, one row per topic. Moderators get *Edit* where everyone else gets *Suggest a change*, and *Manage*, which opens the place in *Staff*. It also has a still map with one pin, photos, hours,
  directions, *Save*, share, *Add photo* and *Suggest a change*. Hours show grouped ("Mon–Fri 8 AM–6 PM"), with
  holiday exceptions.
- **Formatting:** descriptions and notes are Markdown with bold, italics, lists and quotes. `Markdown.svelte` draws them, and `MarkdownInput` is the text box with the *Formatting* help. Links, images and HTML show as typed. Where only words fit (link previews, emails, lists), use `plainText` (`packages/shared/src/text/markdown.ts`).
- **Footer** (`AppFooter`): every page says where the information comes from, and links to the source code (`brand.repository`).
- **Freshness:** "Last confirmed 3 months ago" and "by N people recently". Past a year it warns that details may be
  out of date. *I was here, still accurate* is a one-tap check-in. It is limited to once per window per place.
- **A removed place** is only visible to staff, who can publish it again. Its link says that it may have closed or been removed, like the link of a place that never existed.
- **Staff** (*Staff → Places*): find a place by name, status or category, then read its details, changes, suggestions
  and photos. The page opens for reading; *Edit* is a button, and removing is under *More*. *Export CSV* saves the city on screen.
- **Admin → Cities** lists the ones with work waiting first. Each shows its places and what they are missing: hours, an
  address, or a confirmation in the last year.
  - **Split a city:** add the new one. The places closer to it move there. If the old name covered both, rename it and move its centre too.
  - **Combine two:** make the area of the one that stays large enough, then delete the other. Its places move over.
  - After a save, a message says how many places changed city.

## How it works
- **Fields.** A place has fixed columns (name, address, location, hours, website, phone) and an `attributes`
  object of **facts**. `packages/shared/src/registries/fact-defs.ts` lists them by topic, and drives validation, the edit
  form, the place page, the filters, the suggestion diff and the CSV columns. A fact is true or unknown. One with a `no` in the
  list ("No Wi-Fi") can also be false; for the others a stored false reads as unknown. A fact marked
  `opinion` ("Quiet") is a matter of taste, and shows like any other. "It depends" goes in the note. Each
  topic also has one note, in people's own words ("2 hour limit"). Only facts can be filtered on.
- **A place's city** (`packages/core/src/places/city.ts`) is the one whose circle holds the pin, or the closest centre where circles overlap. Nobody
  chooses it. It is worked out when a place is added or its pin moves, and for every place when a city is added, changed
  or deleted (`refilePlaces`). Suggestions follow their place. A place that no city covers any more stays in the one it was in.
  Circles are not legal borders: when a place near the edge lands in the wrong city, adjust the two centres.
- **Addresses.** `/c/oshkosh/p/the-reading-room` is made from the names of the city and the place, each time one is saved. A second
  one with the same name gets `-2`. After a rename, or a move to another city, the old address says *Nothing here*, also in old notifications.
- **Categories** are the list in `packages/shared/src/registries/categories.ts`: name, icon, colour and order.
  A place stores the slug, so a rename there changes the name everywhere. [How to add one](development.md).
- **Location.** The pin is the location, and the address describes it. In the form, one search (business name, address
  or city) or a tap on the map moves the pin, and the address is looked up from there (`LocationPicker`, `lib/map`).
  *Edit address* corrects it, for example to add a floor; moving the pin more than a few steps looks it up again. When nothing is
  found, the old text stays and opens for editing. The address is stored, so
  pages, search and the CSV need no lookup. `bun run db:doctor` counts published places without one.
- **Hours** are weekly intervals read in the city's time zone, plus `exceptions` (date ranges that replace the
  weekly hours; empty means closed). `null` means unknown, which "open now" treats as not open. Logic:
  `packages/shared/src/time/hours.ts`. Saving drops exceptions that already ended. When exceptions overlap, the last one
  in the list wins. The form edits the week as rows of days (`hours-rows.ts`); a day in no row is closed.
- **List and pins.** The page loads both for the filters in the URL: this city's matches page by page, and every city's as light
  pins (`GET /public/places/pins`, up to `MAX_PINS`; past that the response says `truncated`).
- **Search and lists** (`packages/core/src/places/list.ts`): *Open now* reads each place in its own city's time zone. `q` uses a generated Postgres `tsvector` column with
  prefix matching and accent folding. `listPlaces` says what the order is. Pages use
  keyset cursors, so inserts between pages never skip or repeat a row.
- **Status.** `PUBLISHED` or `REMOVED`; staff move a place between them. Every change writes a `PlaceEvent`
  (created, updated with before/after, status changed). Staff see them under *Changes*.
- **A place listed twice:** *Remove from the app* on the one with less in it. Its photos and saves do not move to the other.
- **Check-in** (`packages/core/src/places/check-in.ts`): stores a row and sets `verifiedAt`. `CHECK_IN_WINDOW_HOURS`
  and `CHECK_IN_RECENT_DAYS` set the limits. Only `PUBLISHED` places accept one.
- **Favorites** are plain rows (`PUT`/`DELETE`), listed under *Saved*.

## What it touches
- A change to `fact-defs.ts` changes every screen above and the CSV. Removing an entry hides old stored values;
  nothing is deleted.
- Deleting a city is refused when one of its places or waiting suggestions would be in no city. To delete a city with its places, delete the places first, also the removed ones. Deleting a place (admins: *Manage* on its page, then *More → Delete*) removes
  everything about it ([what goes](data-model.md#what-happens-on-delete)).
- Approved suggestions create and edit places ([suggestions-and-review](suggestions-and-review.md)).
- `verifiedAt` changes on approved edits, staff edits and check-ins, and drives the freshness label.

## Change it
- **Add or change a fact:** edit `fact-defs.ts`. A `quick` fact also needs its icon name in `registries/icons.ts` and the Lucide component in `apps/web/src/lib/ui/icons.ts`. No migration.
- **Add a real column:** `schema.prisma` + migration, then `placeDetailsSchema`, `toDetails` in
  `packages/shared/src/schemas/place-details.ts` (so the form, history and AI apps see it), `serializePlace`, and the CSV in
  `apps/api/src/features/places/export.ts`.
- **Change the list or filters:** `places/list.ts` (server), `features/map/filters.ts` and `PlaceFilters.svelte` (web); what is worth offering, `places/filter-options.ts`.
