import { createApi, unwrap } from '$lib/api/client.ts';

export async function load({ fetch, params, url }) {
	const api = createApi(fetch);
	const get = (k: string) => url.searchParams.get(k) ?? undefined;
	const query = {
		q: get('q'),
		category: get('category'),
		amenity: url.searchParams.getAll('amenity'),
		openNow: get('openNow') === 'true' ? ('true' as const) : undefined,
		near: get('near'),
		sort: get('near') ? ('distance' as const) : undefined,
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
