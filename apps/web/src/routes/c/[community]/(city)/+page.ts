import { apiFilters, readFilters } from '$features/map/filters.ts';
import { you } from '$features/map/near-me.svelte.ts';
import { createApi, unwrap } from '$lib/api/client.ts';

/** The places that match the filters in the URL: this city's as a list, every city's as pins. */
export async function load({ fetch, url, parent }) {
	const { community, offer } = await parent();
	const api = createApi(fetch).public.places;
	const filters = apiFilters(readFilters(url.searchParams, offer));
	// About 100 m is enough to sort by. The exact position stays on the device.
	const near = you.at && `${you.at.lat.toFixed(3)},${you.at.lng.toFixed(3)}`;
	const query = {
		...filters,
		communityId: community.id,
		...(near && { near, ...(!filters.q && { sort: 'distance' as const }) }),
	};
	const [places, map] = await Promise.all([
		unwrap(api.$get({ query })),
		// The map is optional: if its request fails, the list still works.
		unwrap(api.pins.$get({ query: filters })).catch(() => ({ pins: [], truncated: false })),
	]);
	return { query, places, map };
}
