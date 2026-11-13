import { loadCommunities } from '$features/communities/load.ts';

export async function load({ fetch }) {
	return { communities: await loadCommunities(fetch) };
}
