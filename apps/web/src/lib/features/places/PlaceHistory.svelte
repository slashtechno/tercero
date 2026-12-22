<script lang="ts">
// Staff audit trail for one place (PlaceEvent rows), newest first.
import { suggestionTypeLabels } from '@tercero/shared';
import { page } from '$app/state';
import { fromHere } from '$features/staff/back.ts';
import PersonLink from '$features/staff/PersonLink.svelte';
import SuggestionDiff from '$features/suggestions/SuggestionDiff.svelte';
import type { Paged } from '$lib/api/paged.svelte.ts';
import type { Category, PlaceHistoryEvent, Tag } from '$lib/api/types.ts';
import { timeAgo } from '$lib/format/time.ts';
import { Card, PagedList, TextLink } from '$ui';
import { eventSummary } from './event-summary.ts';

let {
	history,
	categories,
	tags,
}: { history: Paged<PlaceHistoryEvent>; categories: Category[]; tags: Tag[] } = $props();

type Changes = { before?: Record<string, unknown>; after?: Record<string, unknown> };
</script>

<PagedList list={history} class="space-y-3" empty={{ title: 'No history yet' }} errorTitle="Couldn't load history">
	{#snippet row(e)}
		{@const d = e.detail as Changes}
		<Card padding="p-3" class="text-sm">
			<p class="font-medium">{eventSummary(e)}</p>
			<p class="text-xs text-ink-muted">
				{timeAgo(e.createdAt)} · <PersonLink person={e.actor} none="system" />
				{#if e.suggestion} · from <TextLink href="/staff/suggestions/{e.suggestion.id}?{fromHere(page.url)}">{suggestionTypeLabels[e.suggestion.type].toLowerCase()}</TextLink> by <PersonLink person={e.suggestion.submittedBy} />{/if}
			</p>
			{#if e.kind === 'UPDATED' && d.after}
				<div class="mt-2"><SuggestionDiff payload={d.after} current={d.before ?? null} {categories} {tags} /></div>
			{/if}
		</Card>
	{/snippet}
</PagedList>
