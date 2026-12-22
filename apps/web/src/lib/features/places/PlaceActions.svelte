<script lang="ts">
// What most people do on a place page: get directions, save it, share it.
import { directionsUrl } from '@tercero/shared';
import { platform, share } from '$lib/platform';
import { Button, Icon, toasts } from '$ui';
import FavoriteButton from './FavoriteButton.svelte';

let {
	place,
	path,
}: {
	place: { id: string; name: string; lat: number; lng: number; favorited: boolean };
	path: string;
} = $props();

async function onShare() {
	const r = await share(path, place.name);
	if (r === 'copied') toasts.push('success', 'Link copied');
}
</script>

<div class="flex flex-wrap gap-2">
	<Button size="sm" href={directionsUrl(place, platform())}><Icon name="directions" />Directions</Button>
	<FavoriteButton placeId={place.id} favorited={place.favorited} />
	<Button size="sm" variant="secondary" onclick={onShare}><Icon name="share" />Share</Button>
</div>
