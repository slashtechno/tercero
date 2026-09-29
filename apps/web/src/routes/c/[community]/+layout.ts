import { error } from '@sveltejs/kit';
import { ApiRequestError, createApi, unwrap } from '$lib/api/client.ts';

/** Community + taxonomy are loaded once per community and inherited by every child page. */
export async function load({ fetch, params }) {
	const api = createApi(fetch);
	try {
		const [community, categories, tags] = await Promise.all([
			unwrap(api.public.communities[':slug'].$get({ param: { slug: params.community } })),
			unwrap(api.public.categories.$get()),
			unwrap(api.public.tags.$get()),
		]);
		return { community, categories, tags };
	} catch (e) {
		if (e instanceof ApiRequestError && e.status === 404) error(404, 'Community not found');
		throw e;
	}
}
