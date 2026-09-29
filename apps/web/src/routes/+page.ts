import { createApi, unwrap } from '$lib/api/client.ts';

export async function load({ fetch }) {
	const api = createApi(fetch);
	return { communities: await unwrap(api.public.communities.$get()) };
}
