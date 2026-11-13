import { createApi, unwrap } from '$lib/api/client.ts';

/** The public community list, shared by the landing page and the explore page. */
export function loadCommunities(fetch: typeof globalThis.fetch) {
	return unwrap(createApi(fetch).public.communities.$get());
}
