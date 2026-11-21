<script lang="ts">
import { suggestionTypeLabels } from '@tercero/shared';
import { goto } from '$app/navigation';
import { page } from '$app/state';
import { toDetails } from '$features/places/details.ts';
import { staffApi } from '$features/staff/api.ts';
import SuggestionDiff from '$features/suggestions/SuggestionDiff.svelte';
import { errorMessage } from '$lib/api/client.ts';
import type { StaffSuggestion } from '$lib/api/types.ts';
import { distanceText } from '$lib/format/distance.ts';
import { Badge, Button, EmptyState, Field, Loading, PageHeader, Textarea, toasts } from '$ui';

const id = $derived(page.params.id ?? '');
// Back to the queue with the same filter and tab it was opened from.
const back = $derived(`/staff${page.url.search}`);

let s = $state<StaffSuggestion | null>(null);
let current = $state<Record<string, unknown> | null>(null);
let note = $state('');
let busy = $state(false);
let loadError = $state<string | null>(null);

$effect(() => {
	staffApi
		.suggestion(id)
		.then(async (data) => {
			s = data;
			if (data.placeId && data.type !== 'NEW_PLACE')
				current = toDetails(await staffApi.place(data.placeId));
		})
		.catch((err) => (loadError = errorMessage(err, 'Could not load')));
});

async function decide(decision: 'APPROVED' | 'REJECTED') {
	busy = true;
	try {
		await staffApi.review(id, decision, note);
		toasts.push('success', decision === 'APPROVED' ? 'Applied' : 'Rejected');
		await goto(back);
	} finally {
		busy = false;
	}
}
</script>

<PageHeader title={s ? suggestionTypeLabels[s.type] : 'Suggestion'} subtitle={s ? `${s.place?.name ?? ''} · ${s.community.name}` : undefined} {back} />

{#if loadError}<EmptyState title="Couldn't open this suggestion" body={loadError}><Button href={back}>Back to the queue</Button></EmptyState>
{:else if !s}<Loading shape="detail" />
{:else}
	<div class="space-y-4">
		<p class="text-sm text-ink-muted">
			By {s.submittedBy?.displayName ?? 'former member'} (trust {s.submittedBy?.trustScore ?? 0}) · {new Date(s.createdAt).toLocaleString()}
		</p>
		{#if s.note}<p class="rounded-xl bg-surface-muted p-3 text-sm">“{s.note}”</p>{/if}

		{#if s.triage}
			<div class="rounded-xl border border-line p-3 text-sm">
				<p class="font-medium">AI triage: <Badge tone={s.triage.recommendation === 'APPROVE' ? 'brand' : s.triage.recommendation === 'REJECT' ? 'danger' : 'warn'}>{s.triage.recommendation}</Badge> {Math.round(s.triage.confidence * 100)}%</p>
				<p class="mt-1 text-ink-muted">{s.triage.provider} / {s.triage.model}</p>
			</div>
		{/if}

		{#if s.duplicates.length}
			<div class="rounded-xl bg-warn-soft p-3 text-sm text-warn">
				<p class="font-medium">Possible duplicates</p>
				<ul class="mt-1 list-inside list-disc">
					{#each s.duplicates as d (d.id)}<li><a class="underline" href="/staff/places/{d.id}">{d.name}</a> ({distanceText(d.distanceKm)})</li>{/each}
				</ul>
			</div>
		{/if}

		<SuggestionDiff payload={s.payload as Record<string, unknown>} {current} />

		{#if s.status === 'PENDING'}
			<Field label="Note to submitter (optional)"><Textarea bind:value={note} /></Field>
			<div class="flex gap-2">
				<Button variant="danger" loading={busy} onclick={() => decide('REJECTED')} class="flex-1">Reject</Button>
				<Button loading={busy} onclick={() => decide('APPROVED')} class="flex-1">Approve & apply</Button>
			</div>
		{:else}
			<Badge>{s.status.toLowerCase()}</Badge>
		{/if}
	</div>
{/if}
