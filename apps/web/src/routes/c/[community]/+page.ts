import { isFact } from '@tercero/shared';
import { createApi, unwrap } from '$lib/api/client.ts';

export async function load({ fetch, params, url, parent }) {
	const api = createApi(fetch);
	const { categories } = await parent();
	const param = { communitySlug: params.community };
	const get = (k: string) => url.searchParams.get(k) ?? undefined;
	// The list pages through these filters; the map takes every match with the same ones.
	const filters = {
		q: get('q'),
		// A category that no longer exists (an old link) is ignored, so no filter hides results without showing.
		category: categories.some((c) => c.slug === get('category')) ? get('category') : undefined,
		// Like the category: a filter that no longer exists is ignored, not an error page.
		has: url.searchParams.getAll('has').filter(isFact),
		openNow: get('openNow') === 'true' ? ('true' as const) : undefined,
		near: get('near'),
	};
	const query = { ...filters, sort: filters.near ? ('distance' as const) : undefined };
	const [page, map] = await Promise.all([
		unwrap(api.public.communities[':communitySlug'].places.$get({ param, query })),
		// The map is optional: if its request fails, the list still works.
		unwrap(api.public.communities[':communitySlug'].pins.$get({ param, query: filters })).catch(
			() => ({
				pins: [],
				truncated: false,
			}),
		),
	]);
	return {
		places: page.items,
		nextCursor: page.nextCursor,
		query,
		pins: map.pins,
		pinsTruncated: map.truncated,
	};
}
