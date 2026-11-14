<script lang="ts">
// Staff audit trail for one place (PlaceEvent rows), newest first.
import { suggestionTypeLabels } from '@tercero/shared';
import SuggestionDiff from '$features/suggestions/SuggestionDiff.svelte';
import type { Paged } from '$lib/api/paged.svelte.ts';
import type { PlaceHistoryEvent } from '$lib/api/types.ts';
import { timeAgo } from '$lib/format/time.ts';
import { Card, PagedList } from '$ui';

let { history }: { history: Paged<PlaceHistoryEvent> } = $props();

type Detail = {
	before?: Record<string, unknown>;
	after?: Record<string, unknown>;
	from?: string;
	to?: string;
	role?: 'source' | 'target';
	otherName?: string;
};
function summary(e: PlaceHistoryEvent) {
	const d = e.detail as Detail;
	switch (e.kind) {
		case 'CREATED':
			return 'Created';
		case 'UPDATED':
			return `Updated ${Object.keys(d.after ?? {}).join(', ')}`;
		case 'STATUS_CHANGED':
			return `Status ${d.from?.toLowerCase()} → ${d.to?.toLowerCase()}`;
		case 'MERGED':
			return d.role === 'source'
				? `Merged into “${d.otherName}”`
				: `“${d.otherName}” merged into this`;
	}
}
</script>

<PagedList list={history} class="space-y-3" empty={{ title: 'No history yet' }} errorTitle="Couldn't load history">
	{#snippet row(e)}
		{@const d = e.detail as Detail}
		<Card padding="p-3" class="text-sm">
			<p class="font-medium">{summary(e)}</p>
			<p class="text-xs text-ink-muted">
				{timeAgo(e.createdAt)} · {e.actor ?? 'system'}
				{#if e.suggestion} · via {suggestionTypeLabels[e.suggestion.type].toLowerCase()} by {e.suggestion.submittedBy ?? 'former member'}{/if}
			</p>
			{#if e.kind === 'UPDATED' && d.after}
				<div class="mt-2"><SuggestionDiff payload={d.after} current={d.before ?? null} /></div>
			{/if}
		</Card>
	{/snippet}
</PagedList>
