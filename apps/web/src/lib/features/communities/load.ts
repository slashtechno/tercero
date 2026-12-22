import { createApi, unwrap } from '$lib/api/client.ts';

/** The public list of cities, by name. */
export const loadCommunities = (fetch: typeof globalThis.fetch) =>
	unwrap(createApi(fetch).public.communities.$get());

/** How many places the landing page shows. */
const EXAMPLES = 5;

/**
 * Every city, and the places that people confirmed last, whichever city they are in. The landing page still opens when the
 * API is down: `communities` is null then, and the page offers a retry.
 */
export async function loadLanding(fetch: typeof globalThis.fetch) {
	const query = { sort: 'recent' as const, limit: String(EXAMPLES) };
	const [communities, places] = await Promise.all([
		loadCommunities(fetch).catch(() => null),
		unwrap(createApi(fetch).public.places.$get({ query })).catch(() => null),
	]);
	return { communities, places: places?.items ?? [] };
}
