import { error } from '@sveltejs/kit';
import { ApiRequestError, createApi, unwrap } from '$lib/api/client.ts';

/** The city, for every page under it. */
export async function load({ fetch, params }) {
	const communities = createApi(fetch).public.communities;
	try {
		return {
			community: await unwrap(communities[':slug'].$get({ param: { slug: params.community } })),
		};
	} catch (e) {
		if (e instanceof ApiRequestError && e.status === 404) error(404, 'City not found');
		throw e;
	}
}
