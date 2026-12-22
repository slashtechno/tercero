import { redirect } from '@sveltejs/kit';
import { PUBLIC_BUILD_TARGET } from '$env/static/public';
import { home } from '$features/communities/home.ts';
import { loadLanding } from '$features/communities/load.ts';

export async function load({ fetch }) {
	// A full page load on the web is redirected by hooks.server.ts; this covers in-app navigation and the mobile app
	// (which has no landing page). The cookie cannot be read here on the server.
	if (home.get() || PUBLIC_BUILD_TARGET === 'capacitor') redirect(307, '/map');
	return await loadLanding(fetch);
}
