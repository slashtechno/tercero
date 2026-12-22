<script lang="ts">
// One suggestion in a list: the place, what it says, who sent it and when.
import type { Snippet } from 'svelte';
import { personName } from '$features/staff/person.ts';
import type { QueueItem, Suggestion } from '$lib/api/types.ts';
import { Icon, ListRow, StatusBadge, Time } from '$ui';
import { suggestionGist } from './gist.ts';
import { suggestionTitle } from './title.ts';

// Members see their own suggestions; staff rows also carry the submitter.
let {
	suggestion,
	href,
	showStatus = true,
	end: extra,
}: {
	suggestion: Suggestion | QueueItem;
	href?: string;
	/** The queue holds only waiting suggestions, so it leaves the badge out. */
	showStatus?: boolean;
	end?: Snippet;
} = $props();
const sender = $derived('submittedBy' in suggestion ? suggestion.submittedBy : null);
const typeIcon = { NEW_PLACE: 'plus', UPDATE_PLACE: 'pencil', REPORT_CLOSED: 'flag' } as const;
</script>

<ListRow {href}>
	{#snippet lead()}<Icon name={typeIcon[suggestion.type]} class="size-4 shrink-0 text-ink-muted" />{/snippet}
	{#snippet title()}{suggestionTitle(suggestion)} <span class="font-normal text-ink-muted">· {suggestion.community.name}</span>{/snippet}
	{#snippet detail()}{suggestionGist(suggestion)}{/snippet}
	{#snippet end()}
		<span class="flex shrink-0 flex-col items-end gap-0.5 text-xs text-ink-muted">
			{#if showStatus}<StatusBadge status={suggestion.status} corrected={!!suggestion.appliedPayload} />{/if}
			{#if sender}<span class="max-w-28 truncate">{personName(sender)}</span>{/if}
			<Time at={suggestion.createdAt} inLink={!!href} />
		</span>
		{@render extra?.()}
	{/snippet}
</ListRow>
