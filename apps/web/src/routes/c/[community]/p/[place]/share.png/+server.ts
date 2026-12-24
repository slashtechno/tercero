import { categoryOf } from '@tercero/shared';
import { createApi, unwrap } from '$lib/api/client.ts';
import { cardResponse } from '$lib/seo/card/render.ts';

/** The picture for a shared link to a place that has no photo. */
export const GET = ({ fetch, params }) =>
	cardResponse(async () => {
		const api = createApi(fetch).public;
		const [city, place] = await Promise.all([
			unwrap(api.communities[':slug'].$get({ param: { slug: params.community } })),
			unwrap(
				api.communities[':communitySlug'].places[':placeSlug'].$get({
					param: { communitySlug: params.community, placeSlug: params.place },
				}),
			),
		]);
		const { pins } = await unwrap(api.places.pins.$get({ query: { communityId: city.id } }));
		const subtitle = `${categoryOf(place.categorySlug).name} in ${city.name}`;
		return { title: place.name, subtitle, pins, selectedId: place.id, around: [place] };
	});
