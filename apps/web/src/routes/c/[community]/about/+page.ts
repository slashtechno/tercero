import { redirect } from '@sveltejs/kit';

/** The old address, still in shared links. */
export const load = ({ params }) => redirect(308, `/c/${params.community}`);
