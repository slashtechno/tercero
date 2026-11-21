import type { Handle, HandleFetch } from '@sveltejs/kit';
import { PUBLIC_API_BASE_URL } from '$env/static/public';
import {
	BOUNCE_COOKIE,
	BOUNCE_SECONDS,
	HOME_COOKIE,
	homePath,
} from '$features/communities/home.ts';
import { PREFS_KEY } from '$lib/prefs-key.ts';

/**
 * On Vercel the API lives on the same origin under `/api` (PUBLIC_API_BASE_URL=/api).
 * SvelteKit would answer such a request itself and return 404, so send it out through the real network.
 */
export const handleFetch: HandleFetch = ({ event, request, fetch }) => {
	const url = new URL(request.url);
	const isApi = PUBLIC_API_BASE_URL.startsWith('/') && url.pathname.startsWith(PUBLIC_API_BASE_URL);
	return isApi && url.origin === event.url.origin ? globalThis.fetch(request) : fetch(request);
};

/** Security headers for every page. The API sets its own. */
export const handle: Handle = async ({ event, resolve }) => {
	// A signed-in person opens the app where they left off. Everyone else, and search engines, get the landing page.
	const slug = event.url.pathname === '/' && event.cookies.get(HOME_COOKIE);
	if (slug)
		return new Response(null, {
			status: 303,
			headers: {
				location: homePath(slug),
				'cache-control': 'private, no-store',
				// Lets the page undo this redirect if the cookie turns out to be stale (see home.ts).
				'set-cookie': `${BOUNCE_COOKIE}=1; Path=/; Max-Age=${BOUNCE_SECONDS}; SameSite=Lax`,
			},
		});
	const res = await resolve(event, {
		transformPageChunk: ({ html }) => html.replace('%prefs-key%', PREFS_KEY),
	});
	res.headers.set('X-Content-Type-Options', 'nosniff');
	res.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
	res.headers.set('X-Frame-Options', 'SAMEORIGIN');
	res.headers.set('Permissions-Policy', 'geolocation=(self), camera=(), microphone=()');
	return res;
};
