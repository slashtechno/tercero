<script lang="ts">
import { untrack } from 'svelte';
import { timeAgo } from '$lib/format/time.ts';
import { Button, PagedList } from '$ui';
import { inbox } from './inbox.svelte.ts';

$effect(() => {
	untrack(() => inbox.list.reload());
});
</script>

{#if inbox.unread}<div class="mb-2 text-right"><Button size="sm" variant="ghost" onclick={() => inbox.markAllRead()}>Mark all read</Button></div>{/if}
<PagedList list={inbox.list} class="grid gap-2" empty={{ title: 'No notifications', body: "You'll hear here when your suggestions and photos are reviewed." }} errorTitle="Couldn't load your inbox">
	{#snippet row(n)}
		<a href={n.path} onclick={() => inbox.markRead(n.id)} class="block rounded-card border border-line bg-surface p-3 text-sm {n.readAt ? '' : 'border-l-4 border-l-brand'}">
			<p class="font-medium">{n.title}</p>
			<p class="text-ink-muted">{n.body}</p>
			<p class="mt-1 text-xs text-ink-muted">{timeAgo(n.createdAt)}</p>
		</a>
	{/snippet}
</PagedList>
