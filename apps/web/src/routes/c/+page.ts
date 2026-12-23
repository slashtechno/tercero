import { redirect } from '@sveltejs/kit';
import { home } from '$features/communities/home.ts';

/** Only the browser knows the last city. */
export const ssr = false;

/** The *Places* tab, and where the installed app starts: the last city, or the landing page to choose one. */
export function load() {
	const city = home.get();
	redirect(307, city ? `/c/${city}` : '/about');
}
