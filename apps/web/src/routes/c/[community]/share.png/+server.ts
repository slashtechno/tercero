import { createApi, unwrap } from '$lib/api/client.ts';
import { cardResponse } from '$lib/seo/card/render.ts';

/** The picture for a shared link to a city. */
export const GET = ({ fetch, params }) =>
	cardResponse(async () => {
		const api = createApi(fetch).public;
		const city = await unwrap(api.communities[':slug'].$get({ param: { slug: params.community } }));
		const { pins } = await unwrap(api.places.pins.$get({ query: { communityId: city.id } }));
		const subtitle = pins.length === 1 ? '1 third place' : `${pins.length} third places`;
		return { title: city.name, subtitle, pins, around: pins.length ? pins : [city] };
	});
