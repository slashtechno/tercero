import { type Handle, type HandleFetch, redirect } from '@sveltejs/kit';
import { PUBLIC_API_BASE_URL } from '$env/static/public';
import { MEMBER_COOKIE } from '$lib/auth/member-cookie.ts';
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

export const handle: Handle = async ({ event, resolve }) => {
	// Someone signed in opens the site to use it. Everyone else gets the landing page.
	if (event.url.pathname === '/' && event.cookies.get(MEMBER_COOKIE)) redirect(303, '/c');
	const res = await resolve(event, {
		transformPageChunk: ({ html }) => html.replace('%prefs-key%', PREFS_KEY),
	});
	// Security headers for every page. The API sets its own.
	res.headers.set('X-Content-Type-Options', 'nosniff');
	res.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
	res.headers.set('X-Frame-Options', 'SAMEORIGIN');
	res.headers.set('Permissions-Policy', 'geolocation=(self), camera=(), microphone=()');
	return res;
};
