import { redirect } from '@sveltejs/kit';

/** The old address of the form, still in shared links. */
export const load = ({ params }) => redirect(308, `/add?city=${params.community}`);
