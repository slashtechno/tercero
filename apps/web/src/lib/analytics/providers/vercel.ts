import { inject, pageview } from '@vercel/analytics';
import type { TrackView } from '../index.ts';

/**
 * Vercel Web Analytics. Its SvelteKit helper is not used: it counts every change of the URL, so each move of the map
 * would be a page view. The script adds the query of the current URL by itself, and `beforeSend` takes it off.
 */
export function vercelAnalytics(): TrackView {
	inject({
		disableAutoTrack: true,
		beforeSend: (event) => ({ ...event, url: event.url.split(/[?#]/)[0] ?? event.url }),
	});
	return pageview;
}
