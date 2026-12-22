<script lang="ts">
// One change that the reader made directly, as staff, in their own list. Looks like a suggestion there (SuggestionCard).
import { placeHref } from '$features/places/href.ts';
import type { Contribution } from '$lib/api/types.ts';
import { Icon, ListRow, Time } from '$ui';
import { eventSummary } from './event-summary.ts';

let { change: c }: { change: Extract<Contribution, { kind: 'CHANGE' }>['change'] } = $props();
const icon = {
	CREATED: 'plus',
	UPDATED: 'pencil',
	STATUS_CHANGED: 'flag',
	MERGED: 'merge',
} as const;
</script>

<ListRow href={placeHref(c.place)}>
	{#snippet lead()}<Icon name={icon[c.kind]} class="size-4 shrink-0 text-ink-muted" />{/snippet}
	{#snippet title()}{c.place.name} <span class="font-normal text-ink-muted">· {c.place.community.name}</span>{/snippet}
	{#snippet detail()}{eventSummary(c)}{/snippet}
	{#snippet end()}<span class="shrink-0 text-xs text-ink-muted"><Time at={c.createdAt} inLink /></span>{/snippet}
</ListRow>
