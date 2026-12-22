import { loadCommunities } from '$features/communities/load.ts';
import { createApi, unwrap } from '$lib/api/client.ts';
import type { FilterOptions } from '$lib/api/types.ts';

/** What the city page needs once, whatever the filters: the other cities, the filters worth offering, recent changes. */
export async function load({ fetch, params }) {
	const api = createApi(fetch).public;
	const [communities, offer, activity] = await Promise.all([
		loadCommunities(fetch),
		// Filters are optional: without them the page still works.
		unwrap(api.communities[':slug'].filters.$get({ param: { slug: params.community } })).catch(
			(): FilterOptions => ({ categories: [], facts: [], hours: false }),
		),
		unwrap(
			api.communities[':slug'].activity.$get({
				param: { slug: params.community },
				query: { limit: '3' },
			}),
		),
	]);
	return { communities, offer, activity };
}
