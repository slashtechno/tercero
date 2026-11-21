import { redirect } from '@sveltejs/kit';
import { loadCommunities } from '$features/communities/load.ts';

export async function load({ fetch }) {
	const communities = await loadCommunities(fetch);
	// One community leaves nothing to pick, so go straight to it. "All communities" only shows when there are several.
	const [only] = communities;
	if (only && communities.length === 1) redirect(307, `/c/${only.slug}`);
	return { communities };
}
