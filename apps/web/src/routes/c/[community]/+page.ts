import { createApi, unwrap } from '$lib/api/client.ts';

export async function load({ fetch, params, parent }) {
	const { community } = await parent();
	const api = createApi(fetch).public;
	const [places, activity] = await Promise.all([
		unwrap(api.places.$get({ query: { communityId: community.id } })),
		unwrap(
			api.communities[':slug'].activity.$get({
				param: { slug: params.community },
				query: { limit: '5' },
			}),
		),
	]);
	return { places, activity };
}
