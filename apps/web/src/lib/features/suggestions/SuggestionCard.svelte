<script lang="ts">
import { suggestionTypeLabels } from '@tercero/shared';
import type { QueueItem, Suggestion } from '$lib/api/types.ts';
import { formatDate } from '$lib/format/time.ts';
import { Icon } from '$ui';
import SuggestionStatusBadge from './SuggestionStatusBadge.svelte';
import { suggestionTitle } from './title.ts';

// Members see their own suggestions; staff queue rows also carry the submitter.
let {
	suggestion,
	href,
	showStatus = !('submittedBy' in suggestion),
}: {
	suggestion: Suggestion | QueueItem;
	href?: string;
	/** The queue holds only waiting suggestions, so it leaves the badge out. */
	showStatus?: boolean;
} = $props();
const staffRow = $derived('submittedBy' in suggestion ? suggestion : null);
const typeIcon = { NEW_PLACE: 'plus', UPDATE_PLACE: 'wrench', REPORT_CLOSED: 'flag' } as const;
const title = $derived(suggestionTitle(suggestion));
</script>

<svelte:element this={href ? 'a' : 'div'} {href} class="flex min-h-16 min-w-0 items-center gap-3 p-3 {href ? 'hover:bg-canvas' : ''}">
	<span class="flex size-10 shrink-0 items-center justify-center rounded-lg bg-surface-muted text-ink-muted" aria-hidden="true">
		<Icon name={typeIcon[suggestion.type]} class="size-5" />
	</span>
	<span class="min-w-0 flex-1">
		<span class="block truncate font-medium">{title}</span>
		<span class="block truncate text-sm text-ink-muted">
			{suggestionTypeLabels[suggestion.type]}{staffRow?.submittedBy ? ` · ${staffRow.submittedBy.displayName}` : ''} · {suggestion.community.name} · {formatDate(suggestion.createdAt)}
		</span>
	</span>
	<span class="flex shrink-0 flex-col items-end gap-1">
		{#if suggestion.status !== 'PENDING' || showStatus}<SuggestionStatusBadge {suggestion} />{/if}
	</span>
</svelte:element>
