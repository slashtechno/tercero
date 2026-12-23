import { redirect } from '@sveltejs/kit';
import { home } from '$features/communities/home.ts';
import { loadCommunities } from '$features/communities/load.ts';

/** Needs the signed-in session, which only exists in the browser. */
export const ssr = false;

export async function load({ fetch, url }) {
	const communities = await loadCommunities(fetch);
	const slug = url.searchParams.get('city') ?? home.get();
	const city = communities.find((c) => c.slug === slug);
	if (!city) redirect(307, '/about');
	return { communities, city };
}
