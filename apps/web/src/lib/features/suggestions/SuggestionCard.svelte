<script lang="ts">
import { suggestionTypeLabels } from '@tercero/shared';
import type { QueueItem, Suggestion } from '$lib/api/types.ts';
import { Badge, Icon } from '$ui';

// Members see their own suggestions; staff queue rows also carry submitter and triage.
let { suggestion, href }: { suggestion: Suggestion | QueueItem; href?: string } = $props();
const staffRow = $derived('triage' in suggestion ? suggestion : null);
const statusTone = {
	PENDING: 'warn',
	APPROVED: 'brand',
	REJECTED: 'danger',
	WITHDRAWN: 'neutral',
} as const;
const typeIcon = { NEW_PLACE: 'plus', UPDATE_PLACE: 'wrench', REPORT_CLOSED: 'flag' } as const;
const triageTone = { APPROVE: 'brand', REJECT: 'danger', REVIEW: 'neutral' } as const;
const title = $derived(
	suggestion.place?.name ?? (suggestion.payload as { name?: string }).name ?? 'Untitled',
);
</script>

<svelte:element this={href ? 'a' : 'div'} {href} class="flex min-h-16 min-w-0 items-center gap-3 p-3 {href ? 'hover:bg-canvas' : ''}">
	<span class="flex size-10 shrink-0 items-center justify-center rounded-lg bg-surface-muted text-ink-muted" aria-hidden="true">
		<Icon name={typeIcon[suggestion.type]} class="size-5" />
	</span>
	<span class="min-w-0 flex-1">
		<span class="block truncate font-medium">{title}</span>
		<span class="block truncate text-sm text-ink-muted">
			{suggestionTypeLabels[suggestion.type]}{#if staffRow?.submittedBy} · {staffRow.submittedBy.displayName}{/if} · {suggestion.community.name} · {new Date(suggestion.createdAt).toLocaleDateString()}
		</span>
	</span>
	<span class="flex shrink-0 flex-col items-end gap-1">
		{#if suggestion.status !== 'PENDING' || !staffRow}<Badge tone={statusTone[suggestion.status]}>{suggestion.status.toLowerCase()}</Badge>{/if}
		{#if staffRow?.triage}<Badge tone={triageTone[staffRow.triage.recommendation]}>AI: {staffRow.triage.recommendation.toLowerCase()} {Math.round(staffRow.triage.confidence * 100)}%</Badge>{/if}
	</span>
</svelte:element>
