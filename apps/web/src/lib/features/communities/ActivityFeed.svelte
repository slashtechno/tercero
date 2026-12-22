<script lang="ts">
// Recent additions and updates in a community (from PlaceEvent), paged.
import { placeHref } from '$features/places/href.ts';
import { api, unwrap } from '$lib/api/client.ts';
import { Paged } from '$lib/api/paged.svelte.ts';
import type { ActivityItem } from '$lib/api/types.ts';
import { Icon, PagedList, Time } from '$ui';

let {
	slug,
	initial,
}: { slug: string; initial: { items: ActivityItem[]; nextCursor: string | null } } = $props();
// svelte-ignore state_referenced_locally
const feed = new Paged<ActivityItem>(
	(cursor) =>
		unwrap(
			api.public.communities[':slug'].activity.$get({
				param: { slug },
				query: { cursor, limit: '20' },
			}),
		),
	initial,
);
</script>

<PagedList list={feed} class="space-y-2" empty={{ title: 'No activity yet', body: "Additions and updates show up here once they're approved." }} errorTitle="Couldn't load activity">
	{#snippet row(e)}
		<div class="flex items-start gap-3 text-sm">
			<span class="mt-0.5 text-ink-muted"><Icon name={e.place.category.icon} /></span>
			<p class="min-w-0">
				<a class="font-medium" href={placeHref({ ...e.place, community: { slug } })}>{e.place.name}</a>
				{[e.kind === 'CREATED' ? 'was added' : 'was updated', e.by && `by ${e.by}`].filter(Boolean).join(' ')}
				<span class="text-ink-muted">· <Time at={e.createdAt} /></span>
			</p>
		</div>
	{/snippet}
</PagedList>
