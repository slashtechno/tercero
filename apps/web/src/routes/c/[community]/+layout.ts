import { error } from '@sveltejs/kit';
import { loadCommunities } from '$features/communities/load.ts';
import { loadTaxonomy } from '$features/places/taxonomy.ts';
import { ApiRequestError, createApi, unwrap } from '$lib/api/client.ts';

/** Community + taxonomy are loaded once per community and inherited by every child page. */
export async function load({ fetch, params }) {
	const api = createApi(fetch);
	try {
		const [community, taxonomy, filters, communities] = await Promise.all([
			unwrap(api.public.communities[':slug'].$get({ param: { slug: params.community } })),
			loadTaxonomy(api),
			// Only filters that match something here. `categories` (all of them) is for the place form.
			unwrap(
				api.public.communities[':slug'].filters.$get({ param: { slug: params.community } }),
			).catch(() => ({ categories: [], facts: [], hours: false })),
			// For the city switcher.
			loadCommunities(fetch).catch(() => []),
		]);
		return {
			community,
			...taxonomy,
			filters,
			communities,
		};
	} catch (e) {
		if (e instanceof ApiRequestError && e.status === 404) error(404, 'City not found');
		throw e;
	}
}
