<script lang="ts">
// "Use my location": asks for the position on tap, then opens the city it is in, or the closest one.
import { nearestCommunity } from '@tercero/shared';
import { goto } from '$app/navigation';
import type { Community } from '$lib/api/types.ts';
import { closestText } from '$lib/format/distance.ts';
import { Busy } from '$lib/forms/busy.svelte.ts';
import { currentPosition } from '$lib/platform';
import { Button, Icon, toasts } from '$ui';

let {
	communities,
	ondone,
	class: cls = '',
}: { communities: Community[]; ondone?: () => void; class?: string } = $props();
const busy = new Busy();

const find = () =>
	busy.run(async () => {
		try {
			const best = nearestCommunity(communities, await currentPosition());
			if (!best) return;
			if (!best.inside) toasts.push('info', closestText(best.community.name, best.distanceKm));
			await goto(`/c/${best.community.slug}`);
			ondone?.();
		} catch (err) {
			toasts.fail(err, 'Location unavailable');
		}
	});
</script>

<Button variant="secondary" class={cls} loading={busy.now} onclick={find}><Icon name="locate" />Use my location</Button>
