<script lang="ts">
// Directions, share, and "wrong location?" for the place page.
import { directionsUrl } from '@tercero/shared';
import { platform, share } from '$lib/platform';
import { Button, Icon, toasts } from '$ui';

let {
	place,
	path,
	suggestHref,
}: { place: { name: string; lat: number; lng: number }; path: string; suggestHref: string } =
	$props();

async function onShare() {
	const r = await share(path, place.name);
	if (r === 'copied') toasts.push('success', 'Link copied');
}
</script>

<div class="flex flex-wrap gap-2">
	<Button size="sm" href={directionsUrl(place, platform())}><Icon name="directions" />Directions</Button>
	<Button size="sm" variant="secondary" onclick={onShare}><Icon name="share" />Share</Button>
	<Button size="sm" variant="ghost" class="-ml-3" href="{suggestHref}?focus=location"><Icon name="flag" />Wrong location?</Button>
</div>
