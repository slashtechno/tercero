import { redirect } from '@sveltejs/kit';

/** Saved places moved to their own page. Links to the old tab still work. */
export function load({ url }) {
	if (url.searchParams.get('tab') === 'favorites') redirect(307, '/saved');
}
