import type { LatLng } from '@tercero/shared';
import { currentPosition } from '$lib/platform';

/**
 * Where the person is, once they have asked. It lasts until the app is closed, so going to a place and back keeps the dot
 * on the map and the distances. It is never stored or put in an address.
 */
class You {
	at = $state.raw<LatLng | null>(null);

	/** Asks the device. Throws when the person says no or the device does not know. */
	async locate(): Promise<LatLng> {
		this.at = await currentPosition();
		return this.at;
	}
}
export const you = new You();
