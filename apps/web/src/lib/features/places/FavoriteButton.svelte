<script lang="ts">
import { api, unwrap } from '$lib/api/client.ts';
import { session } from '$lib/auth';
import { Button, Icon, toasts } from '$ui';

let { placeId, favorited = $bindable(false) }: { placeId: string; favorited?: boolean } = $props();
let busy = $state(false);

async function toggle() {
	if (!session.signedIn) {
		toasts.push('info', 'Sign in to save places');
		return;
	}
	busy = true;
	try {
		const param = { placeId };
		const res = favorited
			? await unwrap(api.me.favorites[':placeId'].$delete({ param }))
			: await unwrap(api.me.favorites[':placeId'].$put({ param }));
		favorited = res.favorited;
	} finally {
		busy = false;
	}
}
</script>

<Button variant={favorited ? 'primary' : 'secondary'} size="sm" loading={busy} onclick={toggle} aria-pressed={favorited}>
	<Icon name="heart" />{favorited ? 'Saved' : 'Save'}
</Button>
