import { error } from '@sveltejs/kit';
import { loadMapSetup } from '$features/map/load.ts';
import { loadTaxonomy } from '$features/places/taxonomy.ts';
import { ApiRequestError, createApi, unwrap } from '$lib/api/client.ts';

/** Community + taxonomy are loaded once per community and inherited by every child page. */
export async function load({ fetch, params }) {
	const api = createApi(fetch);
	try {
		const [community, taxonomy, setup] = await Promise.all([
			unwrap(api.public.communities[':slug'].$get({ param: { slug: params.community } })),
			loadTaxonomy(api),
			loadMapSetup(fetch),
		]);
		return {
			community,
			...taxonomy,
			...setup,
		};
	} catch (e) {
		if (e instanceof ApiRequestError && e.status === 404) error(404, 'City not found');
		throw e;
	}
}
