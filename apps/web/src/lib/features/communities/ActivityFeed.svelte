<script lang="ts">
// Recent additions and updates in a community (from PlaceEvent), with "load more".
import { api, unwrap } from '$lib/api/client.ts';
import type { ActivityItem } from '$lib/api/types.ts';
import { timeAgo } from '$lib/format/time.ts';
import { Button, EmptyState, Icon } from '$ui';

let {
	slug,
	initial,
}: { slug: string; initial: { items: ActivityItem[]; nextCursor: string | null } } = $props();
// svelte-ignore state_referenced_locally
let items = $state(initial.items);
// svelte-ignore state_referenced_locally
let cursor = $state(initial.nextCursor);
let busy = $state(false);

async function more() {
	if (!cursor || busy) return;
	busy = true;
	try {
		const page = await unwrap(
			api.public.communities[':slug'].activity.$get({
				param: { slug },
				query: { cursor, limit: '20' },
			}),
		);
		items = [...items, ...page.items];
		cursor = page.nextCursor;
	} finally {
		busy = false;
	}
}
</script>

{#if items.length === 0}
	<EmptyState title="No activity yet" body="Additions and updates show up here once they're approved." />
{:else}
	<ol class="space-y-2">
		{#each items as e (e.id)}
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
	{#if cursor}<Button size="sm" variant="ghost" class="mt-2" loading={busy} onclick={more}>Load more</Button>{/if}
{/if}
