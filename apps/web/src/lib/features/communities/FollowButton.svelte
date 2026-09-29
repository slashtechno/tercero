<script lang="ts">
import { session } from '$lib/auth';
import { me } from '$lib/auth/me.svelte.ts';
import { Button, Icon } from '$ui';
import { setFollowing } from './follow.ts';

let { communityId }: { communityId: string } = $props();
const following = $derived(me.follows.has(communityId));
let busy = $state(false);

async function toggle() {
	busy = true;
	try {
		await setFollowing(communityId, !following);
	} finally {
		busy = false;
	}
}
</script>

{#if session.signedIn}
	<Button size="sm" variant={following ? 'secondary' : 'primary'} loading={busy} onclick={toggle}>
		{#if following}<Icon name="check" />Following{:else}<Icon name="plus" />Follow{/if}
	</Button>
{/if}
