import { createApi, unwrap } from '$lib/api/client.ts';

export async function load({ fetch, params, parent }) {
	const { community } = await parent();
	const api = createApi(fetch).public;
	const query = { communityId: community.id };
	const [places, map, activity] = await Promise.all([
		unwrap(api.places.$get({ query })),
		// The map is optional: if its request fails, the list still works.
		unwrap(api.places.pins.$get({ query })).catch(() => ({ pins: [] })),
		unwrap(
			api.communities[':slug'].activity.$get({
				param: { slug: params.community },
				query: { limit: '5' },
			}),
		),
	]);
	return { places, pins: map.pins, activity };
}
