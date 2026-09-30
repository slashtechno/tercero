<script lang="ts">
import { untrack } from 'svelte';
import { timeAgo } from '$lib/format/time.ts';
import { Button, EmptyState, LoadMore, Spinner } from '$ui';
import { inbox } from './inbox.svelte.ts';

$effect(() => {
	untrack(() => inbox.list.reload());
});
</script>

{#if inbox.list.error}<EmptyState title="Couldn't load your inbox" body={inbox.list.error.message}><Button onclick={() => inbox.list.reload()}>Retry</Button></EmptyState>
{:else if inbox.list.loading && inbox.list.items.length === 0}<Spinner />
{:else if inbox.list.items.length === 0}<EmptyState title="No notifications" body="You'll hear here when your suggestions and photos are reviewed." />
{:else}
	{#if inbox.unread}<div class="mb-2 text-right"><Button size="sm" variant="ghost" onclick={() => inbox.markAllRead()}>Mark all read</Button></div>{/if}
	<ul class="grid gap-2">
		{#each inbox.list.items as n (n.id)}
			<li>
				<a href={n.path} onclick={() => inbox.markRead(n.id)} class="block rounded-card border border-line bg-surface p-3 text-sm {n.readAt ? '' : 'border-l-4 border-l-brand'}">
					<p class="font-medium">{n.title}</p>
					<p class="text-ink-muted">{n.body}</p>
					<p class="mt-1 text-xs text-ink-muted">{timeAgo(n.createdAt)}</p>
				</a>
			</li>
		{/each}
	</ul>
	<LoadMore hasMore={inbox.list.hasMore} busy={inbox.list.busy} onclick={() => inbox.list.more()} />
{/if}
