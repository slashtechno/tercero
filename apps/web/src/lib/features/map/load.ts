import { loadCommunities } from '$features/communities/load.ts';
import { createApi, unwrap } from '$lib/api/client.ts';
import type { FilterOptions } from '$lib/api/types.ts';
import { apiFilters, readFilters } from './filters.ts';

type Fetch = typeof globalThis.fetch;

/** What the map screen needs once: the cities, and the filters worth offering. For a `+layout.ts`. */
export async function loadMapSetup(fetch: Fetch) {
	const [communities, offer] = await Promise.all([
		loadCommunities(fetch),
		// Filters are optional: without them the map still works.
		unwrap(createApi(fetch).public.places.filters.$get()).catch(
			(): FilterOptions => ({ categories: [], facts: [], hours: false }),
		),
	]);
	return { communities, offer };
}

/** Every pin that matches the filters in the URL. Runs again when they change. For a `+page.ts`. */
export async function loadPins(fetch: Fetch, url: URL, offer: FilterOptions) {
	const query = apiFilters(readFilters(url.searchParams, offer));
	// The map is optional: if its request fails, the list still works.
	const { pins, truncated } = await unwrap(
		createApi(fetch).public.places.pins.$get({ query }),
	).catch(() => ({ pins: [], truncated: false }));
	return { query, pins, truncated };
}
