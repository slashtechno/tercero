import { redirect } from '@sveltejs/kit';
import { areaAround, areaOf } from '$features/map/area.ts';
import { lastView } from '$features/map/last-view.ts';
import { loadPins } from '$features/map/load.ts';
import { you } from '$features/map/you.svelte.ts';
import { toasts } from '$ui';

// It opens where this browser last looked, which only the browser knows.
export const ssr = false;

export async function load({ fetch, url, parent }) {
	const { communities, offer } = await parent();
	const map = await loadPins(fetch, url, offer);
	// `?city=` and `?near=me` move the map once. They then leave the address, so a reload keeps to where the person went next.
	if (url.searchParams.get('near') === 'me') {
		try {
			lastView.set(areaAround(await you.locate(), map.pins));
		} catch (err) {
			toasts.fail(err, 'Location unavailable');
		}
		redirect(307, '/map');
	}
	const city = communities.find((c) => c.slug === url.searchParams.get('city'));
	if (city) {
		lastView.set(
			areaOf(
				city,
				map.pins.filter((p) => p.community.slug === city.slug),
			),
		);
		redirect(307, '/map');
	}
	return map;
}
