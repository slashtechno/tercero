import { error } from '@sveltejs/kit';
import { ApiRequestError, createApi, unwrap } from '$lib/api/client.ts';

/** Loaded at layout level so the suggest sub-route shares the same place data. */
export async function load({ depends, fetch, params }) {
	depends('app:place');
	const api = createApi(fetch);
	try {
		const place = await unwrap(
			api.public.communities[':communitySlug'].places[':placeSlug'].$get({
				param: { communitySlug: params.community, placeSlug: params.place },
			}),
		);
		return { place };
	} catch (e) {
		if (e instanceof ApiRequestError && e.status === 404) error(404, 'Place not found');
		throw e;
	}
}
