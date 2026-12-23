<script lang="ts">
import { applyPlacePatch, type PlaceDetails, type PlacePatch } from '@tercero/shared';
import { untrack } from 'svelte';
import { goto } from '$app/navigation';
import { page } from '$app/state';
import PlaceDiff from '$features/changes/PlaceDiff.svelte';
import { toDetails } from '$features/places/details.ts';
import PlaceForm from '$features/places/PlaceForm.svelte';
import { loadTaxonomy } from '$features/places/taxonomy.ts';
import { staffApi } from '$features/staff/api.ts';
import { fromHere, staffBack } from '$features/staff/back.ts';
import { waiting } from '$features/staff/waiting.svelte.ts';
import { suggestionGist } from '$features/suggestions/gist.ts';
import { nextWaiting } from '$features/suggestions/next.ts';
import RejectSheet from '$features/suggestions/RejectSheet.svelte';
import ReviewChecks from '$features/suggestions/ReviewChecks.svelte';
import SuggestionByline from '$features/suggestions/SuggestionByline.svelte';
import { suggestionTitle } from '$features/suggestions/title.ts';
import { Loaded } from '$lib/api/loaded.svelte.ts';
import { Busy } from '$lib/forms/busy.svelte.ts';
import { Button, Field, LoadedView, Markdown, MarkdownInput, Note, PageHeader, toasts } from '$ui';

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
let rejecting = $state(false);

// A warning can link from one suggestion to another on this same page. Start over each time: a correction or a note for one
// suggestion must never be sent with another.
$effect(() => {
	void id;
	untrack(() => {
		[note, editing, rejecting] = ['', false, false];
		loaded.reset();
		loaded.reload();
	});
});

// What changed on the place when it was approved. Else the corrected version, else what the member sent.
const shown = $derived(
	(change?.after ?? s?.appliedPayload ?? s?.payload ?? {}) as Record<string, unknown>,
);
const category = $derived(
	loaded.value?.categories.find((c) => c.slug === (shown.categorySlug ?? current?.categorySlug)),
);
/** The form starts from the member's version, on top of the place as it is now. */
const proposal = $derived(
	current ? applyPlacePatch(current, shown as PlacePatch) : (shown as Partial<PlaceDetails>),
);

/** Opens the next waiting suggestion, or goes back when there is none. The list it came from keeps its filter. */
async function openNext() {
	const next = s && (await nextWaiting(s, back).catch(() => null));
	const from = page.url.searchParams.get('from');
	await goto(
		next ? `/staff/suggestions/${next.id}${from ? `?from=${encodeURIComponent(from)}` : ''}` : back,
	);
}
async function decide(decision: 'APPROVED' | 'REJECTED', payload?: Record<string, unknown>) {
	await busy.run(async () => {
		await staffApi.review(id, decision, note, payload);
		const approved = payload ? 'Approved with your changes' : 'Approved';
		toasts.push('success', decision === 'APPROVED' ? approved : 'Rejected');
		waiting.refresh();
		await openNext();
	}, decision);
}
const deciding = $derived(s?.status === 'PENDING' && !editing);
/** A approves, R rejects, N skips to the next one. Not while typing, and not while a dialog is open. */
function onkey(e: KeyboardEvent) {
	const typing = (e.target as HTMLElement).closest('input, textarea, select, [role=dialog]');
	// A held key repeats, and would decide the next suggestion too.
	if (e.repeat) return;
	if (!deciding || busy.now || rejecting || typing || e.metaKey || e.ctrlKey || e.altKey) return;
	if (e.key === 'a') decide('APPROVED');
	else if (e.key === 'r') rejecting = true;
	else if (e.key === 'n') openNext();
	else return;
	e.preventDefault();
}
</script>

<svelte:window onkeydown={onkey} />

<PageHeader title={s ? suggestionTitle(s) : 'Suggestion'} subtitle={s ? `${suggestionGist(s)} · ${s.community.name}` : undefined} {back}>
	{#snippet actions()}
		{#if s?.placeId}<Button variant="secondary" size="sm" href="/staff/places/{s.placeId}?{fromHere(page.url)}">Open the place</Button>{/if}
	{/snippet}
</PageHeader>

<LoadedView of={loaded} errorTitle="Couldn't open this suggestion" shape="detail">
	{#snippet children({ suggestion: s, categories, tags })}
	<div class="space-y-4 {deciding ? 'pb-20' : ''}">
		<SuggestionByline suggestion={s} />
		{#if s.note}<Note><Markdown text={s.note} /></Note>{/if}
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
				<Field label="Note to the member (optional)" hint="They see it with your decision."><MarkdownInput bind:value={note} maxlength={500} /></Field>
				<Button variant="ghost" class="w-full" disabled={busy.now} onclick={() => (editing = false)}>Cancel editing</Button>
			</PlaceForm>
		{:else}
			{#if s.type === 'REPORT_CLOSED'}<Note><Markdown text={(s.payload as { reason: string }).reason} /></Note>
			{:else}<PlaceDiff after={shown} before={change?.before ?? current} {categories} {tags} {category} />{/if}

			{#if s.status !== 'PENDING'}
				{#if s.reviewNote}<div><h2 class="mb-1.5 text-sm font-medium">Note to the member</h2><Note><Markdown text={s.reviewNote} /></Note></div>{/if}
				{#if s.appliedPayload}
					<div>
						<h2 class="mb-1.5 text-sm font-medium">What the member sent</h2>
						<PlaceDiff after={s.payload as Record<string, unknown>} {categories} {tags} {category} />
					</div>
				{/if}
			{/if}
		{/if}
	</div>
	{#if deciding}
		<!-- Always in reach, however long the change is. -->
		<div class="fixed inset-x-0 bottom-nav z-20 border-t border-line bg-surface md:bottom-0">
			<div class="mx-auto flex max-w-2xl gap-2 px-4 py-2.5">
				<Button variant="ghost" title="Next suggestion (N)" disabled={busy.now} onclick={openNext}>Skip</Button>
				<span class="flex-1"></span>
				<Button variant="secondary" title="Reject (R)" disabled={busy.now} onclick={() => (rejecting = true)}>Reject</Button>
				{#if s.type !== 'REPORT_CLOSED'}<Button variant="secondary" disabled={busy.now} onclick={() => (editing = true)}><span>Edit{' '}<span class="max-sm:sr-only">and approve</span></span></Button>{/if}
				<Button title="Approve (A)" loading={busy.on('APPROVED')} disabled={busy.now} onclick={() => decide('APPROVED')}>{s.type === 'REPORT_CLOSED' ? 'Remove the place' : 'Approve'}</Button>
			</div>
		</div>
		<RejectSheet bind:open={rejecting} bind:note busy={busy.now} onreject={() => decide('REJECTED')} />
	{/if}
	{/snippet}
</LoadedView>
