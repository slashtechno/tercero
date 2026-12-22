import { redirect } from '@sveltejs/kit';

/** "Open the app": where the installed web app starts. `/map` picks the city. */
export const GET = () => redirect(303, '/map');
