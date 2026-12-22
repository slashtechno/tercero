<script lang="ts">
import { suggestionTypeLabels } from '@tercero/shared';
import { personName } from '$features/staff/person.ts';
import type { QueueItem, Suggestion } from '$lib/api/types.ts';
import { Icon, ListRow, StatusBadge, Time } from '$ui';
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
</script>

<ListRow {href} title={suggestionTitle(suggestion)}>
	{#snippet lead()}
		<span class="flex size-10 shrink-0 items-center justify-center rounded-lg bg-surface-muted text-ink-muted" aria-hidden="true">
			<Icon name={typeIcon[suggestion.type]} class="size-5" />
		</span>
	{/snippet}
	{#snippet detail()}{suggestionTypeLabels[suggestion.type]} · <Time at={suggestion.createdAt} inLink={!!href} />{staffRow?.submittedBy ? ` · ${personName(staffRow.submittedBy)}` : ''} · {suggestion.community.name}{/snippet}
	{#snippet end()}{#if suggestion.status !== 'PENDING' || showStatus}<StatusBadge status={suggestion.status} corrected={!!suggestion.appliedPayload} />{/if}{/snippet}
</ListRow>
