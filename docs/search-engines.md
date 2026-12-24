# How do search engines and link previews work?

## What people see
- A search result or a shared link shows the page title, a short description, and a picture. A place shows its first photo. A place without one, and a city, show a drawn card: the name over a map with the city's pins. Other pages show the logo (`static/share.png`).
- Place pages can show hours, address and phone in search results.
- Private pages and the suggest forms stay out of search through `privatePaths` in `lib/seo/crawl.ts` (robots.txt). They render only in the browser, so a `noindex` tag alone would not reach crawlers. Error pages stay out through their status (404 or 500).

## How it works
- `apps/web/src/lib/seo/Seo.svelte` writes every tag through `svelte-meta-tags`: title, description, canonical URL, Open Graph, Twitter card and robots. Each public page renders it once and passes its own title, description, `path` and image.
- The cards are the two `share.png` routes under `routes/c/[community]`. They read the public API and pass a title and pins to `lib/seo/card/render.ts`, which turns `ShareCard.svelte` into a PNG. The map under the pins is drawn from the shapes in `lib/map/shapes.ts` (OpenFreeMap, no key); without them the pins show on plain green. The CDN keeps a card for a day, and chat apps keep their own copy for longer, so a new place shows up late. If a card cannot be drawn, the route redirects to the logo.
- `placeJsonLd` (`lib/seo/place-schema.ts`) builds the schema.org `LocalBusiness` data for a place page. It is typed by `schema-dts` and leaves out fields the place does not have.
- `GET /robots.txt` and `GET /sitemap.xml` are routes in `apps/web/src/routes`, built by `lib/seo/crawl.ts`. The sitemap lists the home page, every city and every published place, read from the public API. It is cached for an hour and capped at 50,000 URLs.
- Public pages are server-rendered on the web builds, so crawlers get the tags without running JavaScript. The Capacitor build has no server, so it has no robots or sitemap route.
- Every URL starts with `PUBLIC_WEB_ORIGIN`. If it is wrong, canonical links and the sitemap point at the wrong site.

## Change it
- The card's look: edit `ShareCard.svelte`, then open `/c/<city>/share.png` in a browser. It supports inline styles and flexbox only.
- A new public page: render `<Seo>` with a title from `pageTitle(...)` and a `path`.
- A new private page: render `<Seo noindex>` and add its path to `privatePaths` in `lib/seo/crawl.ts` (required when the page turns SSR off).
