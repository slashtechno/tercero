<script lang="ts">
// One change to a place: what happened, who is behind it, and when. Shows old → new. Staff changes and approved
// suggestions look the same, because both changed the place.
import { page } from '$app/state';
import { fromHere } from '$features/staff/back.ts';
import PersonLink from '$features/staff/PersonLink.svelte';
import type { Category, PlaceChange, Tag } from '$lib/api/types.ts';
import { Icon, TextLink, Time } from '$ui';
import { eventSummary } from './event-summary.ts';
import PlaceDiff from './PlaceDiff.svelte';

let {
	change: c,
	categories,
	tags,
	showPlace = true,
}: {
	change: PlaceChange;
	categories: Category[];
	tags: Tag[];
	/** False on a place's own page. */
	showPlace?: boolean;
} = $props();

const detail = $derived(
	c.detail as { before?: Record<string, unknown>; after?: Record<string, unknown> },
);
const from = $derived(fromHere(page.url));
</script>

<div class="px-3 py-2.5 text-sm">
	<p>
		{#if showPlace}<TextLink href="/staff/places/{c.place.id}?{from}">{c.place.name}</TextLink>{' '}{/if}<span class="font-medium">{eventSummary(c)}</span>
	</p>
	<p class="text-ink-muted">
		{#if c.suggestion}
			<TextLink href="/staff/suggestions/{c.suggestion.id}?{from}">Suggested</TextLink> by <PersonLink person={c.suggestion.submittedBy} />, approved by <PersonLink person={c.actor} none="a former moderator" />
		{:else}
			By <PersonLink person={c.actor} none="a former moderator" />
		{/if}
		· <Time at={c.createdAt} />
	</p>
	{#if detail.after}
		<!-- An edit shows its old and new values at once: that is what a reader of this list wants to know. -->
		<details class="group mt-1" open={c.kind === 'UPDATED'}>
			<summary class="inline-flex min-h-8 cursor-pointer items-center gap-1 text-ink-muted hover:text-ink">{c.kind === 'CREATED' ? 'What was entered' : 'What changed'}<Icon name="chevron-right" class="size-4 transition-transform group-open:rotate-90" /></summary>
			<div class="mt-1"><PlaceDiff after={detail.after} before={detail.before} {categories} {tags} /></div>
		</details>
	{/if}
</div>
