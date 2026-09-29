<script lang="ts">
import type { Leaderboard } from '$lib/api/types.ts';

let { board }: { board: Leaderboard } = $props();
</script>

{#if board.items.length === 0}
	<p class="text-sm text-ink-muted">No approved contributions in the last {board.days} days. Be the first!</p>
{:else}
	<ol class="divide-y divide-line rounded-card border border-line bg-surface text-sm">
		{#each board.items as row, i (row.user.id)}
			<li class="flex items-center justify-between px-3 py-2">
				<span><span class="inline-block w-6 text-ink-muted">{i + 1}.</span>{row.user.displayName}</span>
				<span class="text-ink-muted">{row.approved} approved</span>
			</li>
		{/each}
	</ol>
	<p class="mt-1 text-xs text-ink-muted">Approved suggestions, last {board.days} days. Shows public names; anyone can opt out in Me → Settings.</p>
{/if}
