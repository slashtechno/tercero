import { PUBLIC_WEB_ORIGIN } from '$env/static/public';

/**
 * Share a path of the public website. Uses the system share sheet when there is one, otherwise copies the
 * link. Always builds the URL from PUBLIC_WEB_ORIGIN: inside the native app `location.origin` is not a
 * link anyone else can open.
 */
export async function share(
	path: string,
	title: string,
): Promise<'shared' | 'copied' | 'cancelled'> {
	const url = `${PUBLIC_WEB_ORIGIN}${path}`;
	if (navigator.share) {
		try {
			await navigator.share({ title, url });
			return 'shared';
		} catch (err) {
			if (err instanceof DOMException && err.name === 'AbortError') return 'cancelled';
		}
	}
	await navigator.clipboard.writeText(url);
	return 'copied';
}
