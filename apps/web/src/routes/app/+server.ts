import { redirect } from '@sveltejs/kit';
import { HOME_COOKIE, homePath } from '$features/communities/home.ts';

/** "Open the app": where the installed web app starts. A signed-in person returns to their community, anyone else sees the list. Never the landing page. */
export const GET = ({ cookies }) => redirect(303, homePath(cookies.get(HOME_COOKIE)));
