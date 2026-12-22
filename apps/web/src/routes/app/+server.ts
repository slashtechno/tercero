import { redirect } from '@sveltejs/kit';
import { HOME_COOKIE, homePath } from '$features/communities/home.ts';

/** "Open the app": where the installed web app starts. A returning visitor gets their last city, anyone else the city list. Never the landing page. */
export const GET = ({ cookies }) => redirect(303, homePath(cookies.get(HOME_COOKIE)));
