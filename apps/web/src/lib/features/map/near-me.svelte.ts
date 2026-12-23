import { type LatLng, nearestCommunity } from '@tercero/shared';
import { goto } from '$app/navigation';
import { page } from '$app/state';
import type { Community } from '$lib/api/types.ts';
import { distanceText } from '$lib/format/distance.ts';
import { currentPosition } from '$lib/platform';
import { toasts } from '$ui';

/** Where the person is, once they have asked. Kept until the app closes: for the dot on the map and the order of the list. */
export const you = $state<{ at: LatLng | null }>({ at: null });

/** Asks where the person is and opens the closest city that has places. Resolves to whether they are in that city. */
export async function nearMe(communities: Community[]): Promise<boolean> {
	try {
		you.at = await currentPosition();
	} catch (err) {
		toasts.fail(err, 'Location unavailable');
		return false;
	}
	const nearest = nearestCommunity(
		communities.filter((c) => c._count.places),
		you.at,
	);
	if (!nearest) return false;
	const { community, distanceKm, inside } = nearest;
	await goto(`/c/${community.slug}${page.url.search}`, { invalidateAll: true });
	if (!inside)
		toasts.push(
			'info',
			`No places listed where you are yet. The closest are in ${community.name}, ${distanceText(distanceKm)} away.`,
		);
	return inside;
}
