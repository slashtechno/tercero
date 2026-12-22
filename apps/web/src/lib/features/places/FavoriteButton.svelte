<script lang="ts">
import { api, unwrap } from '$lib/api/client.ts';
import { gated, session } from '$lib/auth';
import { Busy } from '$lib/forms/busy.svelte.ts';
import { Button, Icon } from '$ui';

let { placeId, favorited = $bindable(false) }: { placeId: string; favorited?: boolean } = $props();
const busy = new Busy();

async function set(saved: boolean) {
	await busy.run(async () => {
		const param = { placeId };
		const res = saved
			? await unwrap(api.me.favorites[':placeId'].$put({ param }))
			: await unwrap(api.me.favorites[':placeId'].$delete({ param }));
		favorited = res.favorited;
	});
}
const save = gated('save', () => set(true));
</script>

<Button variant={favorited ? 'primary' : 'secondary'} size="sm" loading={busy.now} disabled={session.status === 'loading'} class="disabled:opacity-100" onclick={() => (favorited ? set(false) : save())} aria-pressed={favorited}>
	<Icon name="heart" />{favorited ? 'Saved' : 'Save'}
</Button>
