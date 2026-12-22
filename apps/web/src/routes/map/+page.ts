import { redirect } from '@sveltejs/kit';
import { areaOf } from '$features/map/area.ts';
import { lastView } from '$features/map/last-view.ts';
import { loadPins } from '$features/map/load.ts';

// It opens where this browser last looked, which only the browser knows.
export const ssr = false;

export async function load({ fetch, url, parent }) {
	const { communities, offer } = await parent();
	const map = await loadPins(fetch, url, offer);
	// `?city=` moves the map there once. It then leaves the address, so a reload keeps to where the person went next.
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
