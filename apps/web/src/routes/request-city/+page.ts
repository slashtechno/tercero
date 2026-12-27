import { redirect } from '@sveltejs/kit';
import { REQUEST_PARAM } from '$features/communities/request-link.ts';

/** The address to share with someone whose city is not here: the landing page, with the dialog to ask for it open. */
export function load() {
	redirect(307, `/about?${REQUEST_PARAM}=open`);
}
