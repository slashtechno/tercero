import { loadLanding } from '$features/communities/load.ts';

export async function load({ fetch }) {
	return await loadLanding(fetch);
}
