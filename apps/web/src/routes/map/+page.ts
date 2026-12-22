import { redirect } from '@sveltejs/kit';
import { home } from '$features/communities/home.ts';
import { loadCommunities } from '$features/communities/load.ts';

// Only the browser knows the last city.
export const ssr = false;

/** The *Places* tab: the last city this browser looked at, else the one with the most places. */
export async function load({ fetch, url }) {
	const communities = await loadCommunities(fetch);
	const city = communities.find((c) => c.slug === home.get()) ?? communities[0];
	redirect(307, city ? `/c/${city.slug}${url.search}` : '/welcome');
}
