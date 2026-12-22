import { redirect } from '@sveltejs/kit';
import { home } from '$features/communities/home.ts';
import { loadLanding } from '$features/communities/load.ts';

export async function load({ fetch }) {
	// A full page load is redirected by hooks.server.ts, which can read the cookie; this covers navigation inside the app.
	const city = home.get();
	if (city) redirect(307, `/c/${city}`);
	return await loadLanding(fetch);
}
