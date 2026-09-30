<script lang="ts">
// Recent additions and updates in a community (from PlaceEvent), paged.
import { api, unwrap } from '$lib/api/client.ts';
import { Paged } from '$lib/api/paged.svelte.ts';
import type { ActivityItem } from '$lib/api/types.ts';
import { timeAgo } from '$lib/format/time.ts';
import { EmptyState, Icon, LoadMore } from '$ui';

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

{#if feed.items.length === 0}
	<EmptyState title="No activity yet" body="Additions and updates show up here once they're approved." />
{:else}
	<ol class="space-y-2">
		{#each feed.items as e (e.id)}
			<li class="flex items-start gap-3 text-sm">
				<span class="mt-0.5 text-ink-muted"><Icon name={e.place.category.icon} /></span>
				<p class="min-w-0">
					<a class="font-medium" href="/c/{slug}/p/{e.place.slug}">{e.place.name}</a>
					{[e.kind === 'CREATED' ? 'was added' : 'was updated', e.by && `by ${e.by}`].filter(Boolean).join(' ')}
					<span class="text-ink-muted">· {timeAgo(e.createdAt)}</span>
				</p>
			</li>
		{/each}
	</ol>
	<LoadMore hasMore={feed.hasMore} busy={feed.busy} onclick={() => feed.more()} />
{/if}
