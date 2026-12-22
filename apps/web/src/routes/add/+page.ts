import { loadCommunities } from '$features/communities/load.ts';
import { loadTaxonomy } from '$features/places/taxonomy.ts';
import { createApi } from '$lib/api/client.ts';

/** Needs the signed-in session, which only exists in the browser. */
export const ssr = false;

export async function load({ fetch, url }) {
	const [communities, taxonomy] = await Promise.all([
		loadCommunities(fetch),
		loadTaxonomy(createApi(fetch)),
	]);
	const city = communities.find((c) => c.slug === url.searchParams.get('city'));
	return { communities, city, ...taxonomy };
}
