import { createApi, unwrap } from '$lib/api/client.ts';

/** The public list of cities, by name. */
export const loadCommunities = (fetch: typeof globalThis.fetch) =>
	unwrap(createApi(fetch).public.communities.$get());

/** How many places the landing page shows. */
const EXAMPLES = 5;

/**
 * Every city, and recently confirmed places: the last one of each city, biggest city first, then others to fill the list.
 * The landing page still opens when the API is down: `communities` is null then, and the page offers a retry.
 */
export async function loadLanding(fetch: typeof globalThis.fetch) {
	const query = { sort: 'recent' as const, limit: '100' };
	const [communities, page] = await Promise.all([
		loadCommunities(fetch).catch(() => null),
		unwrap(createApi(fetch).public.places.$get({ query })).catch(() => null),
	]);
	const recent = page?.items ?? [];
	const biggest = (communities ?? []).toSorted((a, b) => b._count.places - a._count.places);
	const onePerCity = biggest.flatMap((c) => recent.find((p) => p.community.slug === c.slug) ?? []);
	return { communities, places: [...new Set([...onePerCity, ...recent])].slice(0, EXAMPLES) };
}
