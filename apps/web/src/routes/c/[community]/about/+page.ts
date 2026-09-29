import { createApi, unwrap } from '$lib/api/client.ts';

export async function load({ fetch, params }) {
	const api = createApi(fetch);
	const community = api.public.communities[':slug'];
	const param = { slug: params.community };
	const [activity, leaderboard] = await Promise.all([
		unwrap(community.activity.$get({ param, query: { limit: '20' } })),
		unwrap(community.leaderboard.$get({ param })),
	]);
	return { activity, leaderboard };
}
