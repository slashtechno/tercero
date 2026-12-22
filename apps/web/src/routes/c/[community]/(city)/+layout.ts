import { loadCommunities } from '$features/communities/load.ts';
import { createApi, unwrap } from '$lib/api/client.ts';
import type { FilterOptions } from '$lib/api/types.ts';

/** What the city page needs once, whatever the filters: the other cities, and the filters worth offering. */
export async function load({ fetch, params }) {
	const api = createApi(fetch).public;
	const [communities, offer] = await Promise.all([
		loadCommunities(fetch),
		// Filters are optional: without them the page still works.
		unwrap(api.communities[':slug'].filters.$get({ param: { slug: params.community } })).catch(
			(): FilterOptions => ({ categories: [], facts: [], hours: false }),
		),
	]);
	return { communities, offer };
}
