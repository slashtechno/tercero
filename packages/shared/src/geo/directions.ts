import type { LatLng } from '../schemas/common.ts';

/**
 * Link that opens turn-by-turn directions in the platform's maps app.
 * iOS → Apple Maps; Android → geo: intent (user's default maps app); web → Google Maps (works everywhere).
 */
export function directionsUrl(
	to: LatLng & { name?: string },
	platform: 'ios' | 'android' | 'web',
): string {
	const ll = `${to.lat},${to.lng}`;
	const label = encodeURIComponent(to.name ?? '');
	switch (platform) {
		case 'ios':
			return `https://maps.apple.com/?daddr=${ll}&q=${label}`;
		case 'android':
			return `geo:${ll}?q=${ll}(${label})`;
		case 'web':
			return `https://www.google.com/maps/dir/?api=1&destination=${ll}`;
	}
}
