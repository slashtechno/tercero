<script lang="ts">
import { suggestionTypeLabels } from '@tercero/shared';
import type { Suggestion } from '$lib/api/types.ts';
import { Badge, Card } from '$ui';

let { suggestion, href }: { suggestion: Suggestion; href?: string } = $props();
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
		{#if suggestion.submittedBy} · by {suggestion.submittedBy.displayName}{/if}
		· {suggestion.community.name}
	</p>
	{#if suggestion.triage}
		<p class="mt-1 text-xs text-ink-muted">AI: {suggestion.triage.recommendation.toLowerCase()} ({Math.round(suggestion.triage.confidence * 100)}%)</p>
	{/if}
</Card>
