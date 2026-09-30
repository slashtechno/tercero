<script lang="ts">
import { timeAgo } from '$lib/format/time.ts';
import { Button, EmptyState, Spinner } from '$ui';
import { inbox } from './inbox.svelte.ts';

let loadError = $state<string | null>(null);
const load = () => {
	loadError = null;
	inbox.load().catch((err) => (loadError = err instanceof Error ? err.message : 'Could not load'));
};
$effect(load);
</script>

{#if loadError}<EmptyState title="Couldn't load your inbox" body={loadError}><Button onclick={load}>Retry</Button></EmptyState>
{:else if !inbox.items}<Spinner />
{:else if inbox.items.length === 0}<EmptyState title="No notifications" body="You'll hear here when your suggestions and photos are reviewed." />
{:else}
	{#if inbox.unread}<div class="mb-2 text-right"><Button size="sm" variant="ghost" onclick={() => inbox.markAllRead()}>Mark all read</Button></div>{/if}
	<ul class="grid gap-2">
		{#each inbox.items as n (n.id)}
			<li>
				<a href={n.path} onclick={() => inbox.markRead(n.id)} class="block rounded-card border border-line bg-surface p-3 text-sm {n.readAt ? '' : 'border-l-4 border-l-brand'}">
					<p class="font-medium">{n.title}</p>
					<p class="text-ink-muted">{n.body}</p>
					<p class="mt-1 text-xs text-ink-muted">{timeAgo(n.createdAt)}</p>
				</a>
			</li>
		{/each}
	</ul>
{/if}
