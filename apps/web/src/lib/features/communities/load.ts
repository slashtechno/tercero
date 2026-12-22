import { createApi, unwrap } from '$lib/api/client.ts';
import type { PlaceSummary } from '$lib/api/types.ts';

/**
 * The public community list, most published places first (then by name, as the API sends it), so the places worth
 * visiting are on top. Empty communities stay, last: members fill them. Staff pickers use the API's plain name order.
 */
export async function loadCommunities(fetch: typeof globalThis.fetch) {
	const communities = await unwrap(createApi(fetch).public.communities.$get());
	return communities.sort((a, b) => b._count.places - a._count.places);
}

/** Data for the landing page: the communities, plus the best-documented places of the biggest one. Places are optional. */
export async function loadLanding(fetch: typeof globalThis.fetch) {
	// The landing page must still render when the API is down, so a failed list becomes an empty one.
	const communities = await loadCommunities(fetch).catch(() => []);
	const biggest = communities[0];
	if (!biggest || biggest._count.places === 0) return { communities, featured: null };
	try {
		const page = await unwrap(
			createApi(fetch).public.communities[':communitySlug'].places.$get({
				param: { communitySlug: biggest.slug },
				query: { limit: '50' },
			}),
		);
		// The places people know most about say best what the app is for.
		const known = (p: PlaceSummary) =>
			Object.keys(p.attributes).length + (p.hours ? 3 : 0) + (p.images.length ? 5 : 0);
		const places = page.items.toSorted((a, b) => known(b) - known(a)).slice(0, 4);
		return { communities, featured: { community: biggest, places } };
	} catch {
		return { communities, featured: null };
	}
}
