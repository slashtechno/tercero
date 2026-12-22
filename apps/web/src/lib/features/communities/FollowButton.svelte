<script lang="ts">
import { session } from '$lib/auth';
import { me } from '$lib/auth/me.svelte.ts';
import { Busy } from '$lib/forms/busy.svelte.ts';
import { Button, Icon } from '$ui';
import { setFollowing } from './follow.ts';

let { communityId }: { communityId: string } = $props();
const following = $derived(me.follows.has(communityId));
const busy = new Busy();

async function toggle() {
	await busy.run(async () => {
		await setFollowing(communityId, !following);
	});
}
</script>

{#if session.signedIn}
	<Button size="sm" variant={following ? 'secondary' : 'primary'} loading={busy.now} onclick={toggle}>
		{#if following}<Icon name="check" />Following{:else}<Icon name="plus" />Follow{/if}
	</Button>
{/if}
