import { createApi, unwrap } from '$lib/api/client.ts';

export async function load({ fetch, params, url }) {
	const api = createApi(fetch);
	const query = {
		q: url.searchParams.get('q') ?? undefined,
		category: url.searchParams.get('category') ?? undefined,
		amenity: url.searchParams.getAll('amenity'),
		limit: '60',
	};
	const page = await unwrap(
		api.public.communities[':communitySlug'].places.$get({
			param: { communitySlug: params.community },
			query,
		}),
	);
	return { places: page.items, nextCursor: page.nextCursor, query };
}
