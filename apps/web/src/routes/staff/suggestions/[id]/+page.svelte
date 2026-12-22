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
import ReviewChecks from '$features/suggestions/ReviewChecks.svelte';
import SuggestionByline from '$features/suggestions/SuggestionByline.svelte';
import SuggestionDiff from '$features/suggestions/SuggestionDiff.svelte';
import { suggestionTitle } from '$features/suggestions/title.ts';
import { Loaded } from '$lib/api/loaded.svelte.ts';
import { Busy } from '$lib/forms/busy.svelte.ts';
import { Button, Field, LoadedView, Note, PageHeader, Textarea, toasts } from '$ui';

type Change = { before: Record<string, unknown>; after: Record<string, unknown> };

const id = $derived(page.params.id ?? '');
const back = $derived(staffBack(page.url, '/staff'));

const loaded = new Loaded(async () => {
	const [suggestion, taxonomy] = await Promise.all([staffApi.suggestion(id), loadTaxonomy()]);
	const { type, status, placeId } = suggestion;
	// A waiting change compares with the place as it is now, an approved one with the place as it was then.
	const compare = type === 'UPDATE_PLACE' && status === 'PENDING' && placeId;
	const current = compare ? toDetails(await staffApi.place(compare)) : null;
	const change = suggestion.change as Change | null;
	return { suggestion, current, change, ...taxonomy };
});
const s = $derived(loaded.value?.suggestion);
const current = $derived(loaded.value?.current ?? null);
const change = $derived(loaded.value?.change ?? null);
let note = $state('');
const busy = new Busy();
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

// What changed on the place when it was approved. Else the corrected version, else what the member sent.
const shown = $derived(
	(change?.after ?? s?.appliedPayload ?? s?.payload ?? {}) as Record<string, unknown>,
);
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
	await busy.run(async () => {
		await staffApi.review(id, decision, note, payload);
		const approved = payload ? 'Approved with your changes' : 'Approved';
		toasts.push('success', decision === 'APPROVED' ? approved : 'Rejected');
		await goto(back);
	});
}
</script>

{#snippet noteField()}
	<Field label="Note to the member (optional)" hint="They see this with your decision. If you reject it, say why."><Textarea bind:value={note} maxlength={500} /></Field>
{/snippet}

<PageHeader title={s ? suggestionTitle(s) : 'Suggestion'} subtitle={s ? `${suggestionTypeLabels[s.type]} · ${s.community.name}` : undefined} {back}>
	{#snippet actions()}
		{#if s?.placeId}<Button variant="secondary" size="sm" href="/staff/places/{s.placeId}?{fromHere(page.url)}">Open the place</Button>{/if}
	{/snippet}
</PageHeader>

<LoadedView of={loaded} errorTitle="Couldn't open this suggestion" shape="detail">
	{#snippet children({ suggestion: s, categories, tags })}
	<div class="space-y-4">
		<SuggestionByline suggestion={s} />
		{#if s.note}<Note>“{s.note}”</Note>{/if}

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
				disabled={busy.now}
				onsubmit={(details, change) => decide('APPROVED', current ? change : details)}
			>
				{@render noteField()}
				<Button variant="ghost" class="w-full" disabled={busy.now} onclick={() => (editing = false)}>Cancel editing</Button>
			</PlaceForm>
		{:else}
			<SuggestionDiff payload={shown} current={change?.before ?? current} {categories} {tags} />
			{#if pin}{#key pin}<LocationMap at={pin} category={pinCategory} label="Map of the suggested location" />{/key}{/if}

			{#if s.status === 'PENDING'}
				{@render noteField()}
				<div class="flex flex-wrap gap-2">
					<Button variant="danger" disabled={busy.now} onclick={() => decide('REJECTED')} class="flex-1">Reject</Button>
					{#if s.type !== 'REPORT_CLOSED'}<Button variant="secondary" disabled={busy.now} onclick={() => (editing = true)} class="flex-1">Edit first</Button>{/if}
					<Button loading={busy.now} onclick={() => decide('APPROVED')} class="flex-1">Approve</Button>
				</div>
			{:else}
				{#if s.reviewNote}<Note>“{s.reviewNote}”</Note>{/if}
				{#if s.appliedPayload}
					<h2 class="font-medium">What the member sent</h2>
					<SuggestionDiff payload={s.payload as Record<string, unknown>} {categories} {tags} />
				{/if}
			{/if}
		{/if}
	</div>
	{/snippet}
</LoadedView>
