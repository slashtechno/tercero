import type { LatLng } from '@tercero/shared';

/**
 * One-shot location. Web: the browser prompt. Native: the WebView forwards to the OS permission
 * (strings in Info.plist / AndroidManifest). Rejects with a human message.
 */
export function currentPosition(): Promise<LatLng> {
	return new Promise((resolve, reject) => {
		if (!('geolocation' in navigator)) return reject(new Error('Location is not available'));
		navigator.geolocation.getCurrentPosition(
			(p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude }),
			(err) =>
				reject(
					new Error(
						err.code === err.PERMISSION_DENIED
							? 'Location permission denied'
							: 'Could not get your location',
					),
				),
			{ enableHighAccuracy: false, timeout: 10_000, maximumAge: 5 * 60_000 },
		);
	});
}
