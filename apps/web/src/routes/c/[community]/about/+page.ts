import { createApi, unwrap } from '$lib/api/client.ts';

export async function load({ fetch, params }) {
	const api = createApi(fetch);
	const activity = await unwrap(
		api.public.communities[':slug'].activity.$get({
			param: { slug: params.community },
			query: { limit: '20' },
		}),
	);
	return { activity };
}
