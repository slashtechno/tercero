import { api, unwrap } from '$lib/api/client.ts';
import { me } from '$lib/auth/me.svelte.ts';

/** Follow/unfollow, then refresh `me` so every "my communities" view updates. */
export async function setFollowing(communityId: string, following: boolean) {
	const param = { communityId };
	const endpoint = api.me.communities[':communityId'].follow;
	if (following) await unwrap(endpoint.$put({ param }));
	else await unwrap(endpoint.$delete({ param }));
	await me.refresh();
}
