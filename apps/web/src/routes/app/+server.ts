import { redirect } from '@sveltejs/kit';

/** "Open the app": where the installed web app starts. Never the landing page. */
export const GET = () => redirect(303, '/map');
