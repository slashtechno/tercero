import { error, redirect } from '@sveltejs/kit';
import { placeHref } from '$features/places/href.ts';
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
		if (e instanceof ApiRequestError && e.status === 404) {
			// Merged duplicates point at the surviving place.
			const movedTo = (e.details as { movedTo?: Parameters<typeof placeHref>[0] } | undefined)
				?.movedTo;
			if (movedTo) redirect(301, placeHref(movedTo));
			error(404, 'Place not found');
		}
		throw e;
	}
}
