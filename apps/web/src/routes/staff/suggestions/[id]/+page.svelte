<script lang="ts">
import {
	applyPlacePatch,
	type LatLng,
	type PlaceDetails,
	type PlacePatch,
	suggestionTypeLabels,
} from '@tercero/shared';
import { untrack } from 'svelte';
import { goto } from '$app/navigation';
import { page } from '$app/state';
import { toDetails } from '$features/places/details.ts';
import LocationMap from '$features/places/LocationMap.svelte';
import PlaceForm from '$features/places/PlaceForm.svelte';
import { loadTaxonomy } from '$features/places/taxonomy.ts';
import { staffApi } from '$features/staff/api.ts';
import { fromHere, staffBack } from '$features/staff/back.ts';
import PersonLink from '$features/staff/PersonLink.svelte';
import ReviewChecks from '$features/suggestions/ReviewChecks.svelte';
import { recordText } from '$features/suggestions/record.ts';
import SuggestionDiff from '$features/suggestions/SuggestionDiff.svelte';
import SuggestionStatusBadge from '$features/suggestions/SuggestionStatusBadge.svelte';
import { suggestionTitle } from '$features/suggestions/title.ts';
import { Loaded } from '$lib/api/loaded.svelte.ts';
import { timeAgo } from '$lib/format/time.ts';
import { Button, Field, LoadedView, PageHeader, Textarea, TextLink, toasts } from '$ui';

const id = $derived(page.params.id ?? '');
const back = $derived(staffBack(page.url, '/staff'));

const loaded = new Loaded(async () => {
	const [suggestion, taxonomy] = await Promise.all([staffApi.suggestion(id), loadTaxonomy()]);
	const { type, status, placeId } = suggestion;
	// The place as it is now. Only for a waiting change: once decided, comparing with today's place says nothing.
	const compare = type === 'UPDATE_PLACE' && status === 'PENDING' && placeId;
	const current = compare ? toDetails(await staffApi.place(compare)) : null;
	return { suggestion, current, ...taxonomy };
});
const s = $derived(loaded.value?.suggestion);
const current = $derived(loaded.value?.current ?? null);
let note = $state('');
let busy = $state(false);
let editing = $state(false);

// "Compare" goes from one suggestion to another on this same page. Start over each time: a correction or a note for one
// suggestion must never be sent with another.
$effect(() => {
	void id;
	untrack(() => {
		[note, editing] = ['', false];
		loaded.reset();
		loaded.reload();
	});
});

// What was applied when it was corrected, else what the member sent.
const shown = $derived((s?.appliedPayload ?? s?.payload ?? {}) as Record<string, unknown>);
const pin = $derived(shown.location as LatLng | undefined);
const pinCategory = $derived(
	loaded.value?.categories.find(
		(c) => c.slug === (shown.categorySlug ?? current?.categorySlug),
	) ?? {
		slug: 'other',
		icon: 'pin',
	},
);
/** The form starts from the member's version, on top of the place as it is now. */
const proposal = $derived(
	current ? applyPlacePatch(current, shown as PlacePatch) : (shown as Partial<PlaceDetails>),
);

async function decide(decision: 'APPROVED' | 'REJECTED', payload?: Record<string, unknown>) {
	busy = true;
	try {
		await staffApi.review(id, decision, note, payload);
		const approved = payload ? 'Approved with your changes' : 'Approved';
		toasts.push('success', decision === 'APPROVED' ? approved : 'Rejected');
		await goto(back);
	} finally {
		busy = false;
	}
}
</script>

{#snippet noteField()}
	<Field label="Note to the member (optional)" hint="They see this with your decision. If you reject it, say why."><Textarea bind:value={note} maxlength={500} /></Field>
{/snippet}

<PageHeader title={s ? suggestionTitle(s) : 'Suggestion'} subtitle={s ? `${suggestionTypeLabels[s.type]} · ${s.community.name}` : undefined} {back} />

<LoadedView of={loaded} errorTitle="Couldn't open this suggestion" shape="detail">
	{#snippet children({ suggestion: s, categories, tags })}
	<div class="space-y-4">
		<p class="text-sm text-ink-muted">
			By <PersonLink person={s.submittedBy} />{#if s.submitterRecord}{' '}({recordText(s.submitterRecord)}){/if} · {timeAgo(s.createdAt)}{#if s.placeId}{' · '}<TextLink href="/staff/places/{s.placeId}?{fromHere(page.url)}">Open the place</TextLink>{/if}
		</p>
		{#if s.note}<p class="rounded-xl bg-surface-muted p-3 text-sm">“{s.note}”</p>{/if}

		<ReviewChecks checks={s.checks} />

		{#if editing}
			<PlaceForm
				{categories}
				{tags}
				baseline={current ?? undefined}
				initial={proposal}
				defaultCenter={{ lat: s.community.lat, lng: s.community.lng }}
				timezone={s.community.timezone}
				submitLabel="Approve with changes"
				disabled={busy}
				onsubmit={(details, change) => decide('APPROVED', current ? change : details)}
			>
				{@render noteField()}
				<Button variant="ghost" class="w-full" disabled={busy} onclick={() => (editing = false)}>Cancel editing</Button>
			</PlaceForm>
		{:else}
			<SuggestionDiff payload={shown} {current} {categories} {tags} />
			{#if pin}{#key pin}<LocationMap at={pin} category={pinCategory} label="Map of the suggested location" />{/key}{/if}

			{#if s.status === 'PENDING'}
				{@render noteField()}
				<div class="flex flex-wrap gap-2">
					<Button variant="danger" disabled={busy} onclick={() => decide('REJECTED')} class="flex-1">Reject</Button>
					{#if s.type !== 'REPORT_CLOSED'}<Button variant="secondary" disabled={busy} onclick={() => (editing = true)} class="flex-1">Edit first</Button>{/if}
					<Button loading={busy} onclick={() => decide('APPROVED')} class="flex-1">Approve</Button>
				</div>
			{:else}
				<p class="text-sm text-ink-muted">
					<SuggestionStatusBadge suggestion={s} />
					{#if s.reviewedAt}by <PersonLink person={s.reviewedBy} none="automatic review" /> · {timeAgo(s.reviewedAt)}{/if}
				</p>
				{#if s.reviewNote}<p class="rounded-xl bg-surface-muted p-3 text-sm">“{s.reviewNote}”</p>{/if}
				{#if s.appliedPayload}
					<h2 class="font-medium">What the member sent</h2>
					<SuggestionDiff payload={s.payload as Record<string, unknown>} {categories} {tags} />
				{/if}
			{/if}
		{/if}
	</div>
	{/snippet}
</LoadedView>
