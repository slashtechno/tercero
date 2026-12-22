import { loadPins } from '$features/map/load.ts';
import { createApi, unwrap } from '$lib/api/client.ts';

export async function load({ fetch, url, parent }) {
	const { community, offer } = await parent();
	const map = await loadPins(fetch, url, offer);
	const seed = await unwrap(
		createApi(fetch).public.places.$get({ query: { ...map.query, communityId: community.id } }),
	);
	return { ...map, seed };
}
