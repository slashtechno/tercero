<script lang="ts">
// Directions and share: the two things most people do on a place page.
import { directionsUrl } from '@tercero/shared';
import { platform, share } from '$lib/platform';
import { Button, Icon, toasts } from '$ui';

let { place, path }: { place: { name: string; lat: number; lng: number }; path: string } = $props();

async function onShare() {
	const r = await share(path, place.name);
	if (r === 'copied') toasts.push('success', 'Link copied');
}
</script>

<div class="flex flex-wrap gap-2">
	<Button size="sm" href={directionsUrl(place, platform())}><Icon name="directions" />Directions</Button>
	<Button size="sm" variant="secondary" onclick={onShare}><Icon name="share" />Share</Button>
</div>
