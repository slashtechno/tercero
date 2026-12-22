import { createApi, unwrap } from '$lib/api/client.ts';

/** The public list of cities, by name. */
export const loadCommunities = (fetch: typeof globalThis.fetch) =>
	unwrap(createApi(fetch).public.communities.$get());

/** The landing page still opens when the API is down. `communities` is null then, and the page offers a retry. */
export const loadLanding = async (fetch: typeof globalThis.fetch) => ({
	communities: await loadCommunities(fetch).catch(() => null),
});
