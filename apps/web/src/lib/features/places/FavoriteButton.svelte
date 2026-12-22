<script lang="ts">
import { api, unwrap } from '$lib/api/client.ts';
import { session } from '$lib/auth';
import { Busy } from '$lib/forms/busy.svelte.ts';
import { Button, Icon, toasts } from '$ui';

let { placeId, favorited = $bindable(false) }: { placeId: string; favorited?: boolean } = $props();
const busy = new Busy();

async function toggle() {
	if (!session.signedIn) {
		toasts.push('info', 'Sign in to save places');
		return;
	}
	await busy.run(async () => {
		const param = { placeId };
		const res = favorited
			? await unwrap(api.me.favorites[':placeId'].$delete({ param }))
			: await unwrap(api.me.favorites[':placeId'].$put({ param }));
		favorited = res.favorited;
	});
}
</script>

<Button variant={favorited ? 'primary' : 'secondary'} size="sm" loading={busy.now} onclick={toggle} aria-pressed={favorited}>
	<Icon name="heart" />{favorited ? 'Saved' : 'Save'}
</Button>
