import { Share } from '@capacitor/share';
import { PUBLIC_WEB_ORIGIN } from '$env/static/public';
import { absoluteUrl } from '$lib/seo/site.ts';

/**
 * Share a path of the public website. The Capacitor plugin opens the native share sheet on iOS/Android and uses
 * the Web Share API in browsers; where neither exists (most desktop browsers) the link is copied instead.
 * The URL always uses PUBLIC_WEB_ORIGIN: inside the native app `location.origin` is not a real website.
 */
export async function share(
	path: string,
	title: string,
): Promise<'shared' | 'copied' | 'cancelled'> {
	const url = absoluteUrl(PUBLIC_WEB_ORIGIN, path);
	if ((await Share.canShare()).value) {
		try {
			await Share.share({ title, url });
			return 'shared';
		} catch {
			return 'cancelled';
		}
	}
	await navigator.clipboard.writeText(url);
	return 'copied';
}
