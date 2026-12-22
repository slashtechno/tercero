import { redirect } from '@sveltejs/kit';
import { home } from '$features/communities/home.ts';
import { loadLanding } from '$features/communities/load.ts';

export async function load({ fetch }) {
	// A full page load is redirected by hooks.server.ts, which can read the cookie; this covers navigation inside the app.
	if (home.get()) redirect(307, '/map');
	return await loadLanding(fetch);
}
