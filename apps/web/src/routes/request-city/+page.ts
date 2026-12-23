import { loadCommunities } from '$features/communities/load.ts';

/** Needs the signed-in session, which only exists in the browser. */
export const ssr = false;

export const load = async ({ fetch }) => ({ communities: await loadCommunities(fetch) });
