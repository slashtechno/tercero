import { redirect } from '@sveltejs/kit';

/** The old list of cities. Search engines still have the link. */
export const load = () => redirect(308, '/map');
