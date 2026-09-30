<script lang="ts">
import { suggestionTypeLabels } from '@tercero/shared';
import type { QueueItem, Suggestion } from '$lib/api/types.ts';
import { Badge, Card } from '$ui';

// Members see their own suggestions; staff queue rows also carry submitter and triage.
let { suggestion, href }: { suggestion: Suggestion | QueueItem; href?: string } = $props();
const staffRow = $derived('triage' in suggestion ? suggestion : null);
const tone = {
	PENDING: 'warn',
	APPROVED: 'brand',
	REJECTED: 'danger',
	WITHDRAWN: 'neutral',
} as const;
const title = $derived(
	suggestion.place?.name ?? (suggestion.payload as { name?: string }).name ?? 'Untitled',
);
</script>

<Card {href} class="p-3">
	<div class="flex items-center justify-between gap-2">
		<p class="truncate font-medium">{title}</p>
		<Badge tone={tone[suggestion.status]}>{suggestion.status.toLowerCase()}</Badge>
	</div>
	<p class="mt-0.5 text-sm text-ink-muted">
		{suggestionTypeLabels[suggestion.type]} · {new Date(suggestion.createdAt).toLocaleDateString()}
		{#if staffRow?.submittedBy} · by {staffRow.submittedBy.displayName}{/if}
		· {suggestion.community.name}
	</p>
	{#if staffRow?.triage}
		<p class="mt-1 text-xs text-ink-muted">AI: {staffRow.triage.recommendation.toLowerCase()} ({Math.round(staffRow.triage.confidence * 100)}%)</p>
	{/if}
</Card>
