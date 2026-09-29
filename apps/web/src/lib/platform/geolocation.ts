import { Geolocation } from '@capacitor/geolocation';
import type { LatLng } from '@tercero/shared';

/**
 * One-shot location. The Capacitor plugin asks the OS on iOS/Android (prompt texts in mobile/native.yaml) and
 * uses the browser's geolocation on the web, so there is one code path. Rejects with a human message.
 */
export async function currentPosition(): Promise<LatLng> {
	try {
		const p = await Geolocation.getCurrentPosition({ enableHighAccuracy: false, timeout: 10_000 });
		return { lat: p.coords.latitude, lng: p.coords.longitude };
	} catch (err) {
		const denied = err instanceof Error && /denied|permission/i.test(err.message);
		throw new Error(denied ? 'Location permission denied' : 'Could not get your location');
	}
}
