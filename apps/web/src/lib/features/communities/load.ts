import { createApi, unwrap } from '$lib/api/client.ts';

/** The public community list, shared by the landing page and the explore page. Empty communities stay: members fill them. */
export function loadCommunities(fetch: typeof globalThis.fetch) {
	return unwrap(createApi(fetch).public.communities.$get());
}

/** Data for the landing page: the communities, plus a few real places from the biggest one. Places are optional. */
export async function loadLanding(fetch: typeof globalThis.fetch) {
	// The landing page must still render when the API is down, so a failed list becomes an empty one.
	const communities = await loadCommunities(fetch).catch(() => []);
	const biggest = [...communities].sort((a, b) => b._count.places - a._count.places)[0];
	if (!biggest || biggest._count.places === 0) return { communities, featured: null };
	try {
		const page = await unwrap(
			createApi(fetch).public.communities[':communitySlug'].places.$get({
				param: { communitySlug: biggest.slug },
				query: { limit: '4' },
			}),
		);
		return { communities, featured: { community: biggest, places: page.items } };
	} catch {
		return { communities, featured: null };
	}
}
