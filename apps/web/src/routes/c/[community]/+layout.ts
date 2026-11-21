import { error } from '@sveltejs/kit';
import { loadCommunities } from '$features/communities/load.ts';
import { ApiRequestError, createApi, unwrap } from '$lib/api/client.ts';

/** Community + taxonomy are loaded once per community and inherited by every child page. */
export async function load({ fetch, params }) {
	const api = createApi(fetch);
	try {
		const [community, categories, tags, communityCategories, communities] = await Promise.all([
			unwrap(api.public.communities[':slug'].$get({ param: { slug: params.community } })),
			unwrap(api.public.categories.$get()),
			unwrap(api.public.tags.$get()),
			// The filter row offers only categories that have places here. `categories` (all) is for the place form.
			unwrap(
				api.public.communities[':slug'].categories.$get({ param: { slug: params.community } }),
			).catch(() => []),
			// Only to know whether there is another community to switch to.
			loadCommunities(fetch).catch(() => []),
		]);
		return {
			community,
			categories,
			tags,
			communityCategories,
			hasOtherCommunities: communities.length > 1,
		};
	} catch (e) {
		if (e instanceof ApiRequestError && e.status === 404) error(404, 'Community not found');
		throw e;
	}
}
