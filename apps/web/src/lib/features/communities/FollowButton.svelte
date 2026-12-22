<script lang="ts">
import { gated, session } from '$lib/auth';
import { me } from '$lib/auth/me.svelte.ts';
import { Busy } from '$lib/forms/busy.svelte.ts';
import { Button, Icon } from '$ui';
import { setFollowing } from './follow.ts';

let { communityId }: { communityId: string } = $props();
const following = $derived(me.follows.has(communityId));
const busy = new Busy();

const set = (follow: boolean) => busy.run(() => setFollowing(communityId, follow));
const follow = gated('follow', () => set(true));
</script>

<Button size="sm" variant={following ? 'secondary' : 'primary'} loading={busy.now} disabled={session.status === 'loading'} class="disabled:opacity-100" onclick={() => (following ? set(false) : follow())}>
	{#if following}<Icon name="check" />Following{:else}<Icon name="plus" />Follow{/if}
</Button>
