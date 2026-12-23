<script lang="ts">
// Admin → Cities: the ones people asked for, most wanted first. Shows nothing when there are none.
import { type CommunityInput, shortCityName } from '@tercero/shared';
import { api, unwrap } from '$lib/api/client.ts';
import { Loaded } from '$lib/api/loaded.svelte.ts';
import type { AdminCommunity, CityRequest } from '$lib/api/types.ts';
import { plural } from '$lib/format/text.ts';
import { Button, confirmAction, List, ListRow, toasts } from '$ui';

let {
	cities,
	onadd,
}: {
	/** The cities now. Requests are read again when they change, since a new city answers some. */
	cities: AdminCommunity[];
	/** Opens the form for a new city, filled in. */
	onadd: (start: Partial<CommunityInput>) => void;
} = $props();
const requests = new Loaded(() => unwrap(api.admin.communities.requests.$get()));
$effect(() => {
	void cities;
	requests.reload();
});

const start = ({ name, lat, lng }: CityRequest) => ({
	name: shortCityName(name),
	center: { lat, lng },
});
async function dismiss({ name, lat, lng, people }: CityRequest) {
	const yes = await confirmAction({
		title: `Dismiss ${shortCityName(name)}?`,
		body: `This deletes the requests from ${plural(people, 'person', 'people')}. They won't be told, even if you add the city later. You can't undo this.`,
		action: 'Dismiss',
		tone: 'danger',
	});
	if (!yes) return;
	await unwrap(
		api.admin.communities.requests.$delete({ query: { name, lat: String(lat), lng: String(lng) } }),
	);
	toasts.push('success', 'Dismissed');
	await requests.reload();
}
</script>

{#if requests.value?.length}
	<section class="mt-6">
		<h2 class="mb-2 text-sm text-ink-muted">Cities people asked for</h2>
		<List>
			{#each requests.value as r (`${r.name} ${r.lat},${r.lng}`)}
				<li>
					<ListRow title={r.name} detail={plural(r.people, 'person', 'people')}>
						{#snippet end()}
							<Button size="sm" variant="ghost" onclick={() => dismiss(r)}>Dismiss</Button>
							<Button size="sm" variant="secondary" onclick={() => onadd(start(r))}>Add</Button>
						{/snippet}
					</ListRow>
				</li>
			{/each}
		</List>
	</section>
{/if}
