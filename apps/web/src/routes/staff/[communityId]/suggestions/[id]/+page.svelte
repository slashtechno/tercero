<script lang="ts">
import { suggestionTypeLabels } from '@tercero/shared';
import { goto } from '$app/navigation';
import { page } from '$app/state';
import SuggestionDiff from '$features/suggestions/SuggestionDiff.svelte';
import type { StaffSuggestion } from '$lib/api/types.ts';
import { Badge, Button, Field, PageHeader, Spinner, Textarea, toasts } from '$ui';
import { staffFor } from '../../queue.svelte.ts';

const communityId = $derived(page.params.communityId ?? '');
const id = $derived(page.params.id ?? '');
const staff = $derived(staffFor(communityId));

let s = $state<StaffSuggestion | null>(null);
let current = $state<Record<string, unknown> | null>(null);
let note = $state('');
let busy = $state(false);

$effect(() => {
	staff.suggestion(id).then(async (data) => {
		s = data;
		if (data.placeId) {
			const p = await staff.place(data.placeId);
			current = {
				name: p.name,
				categorySlug: p.category.slug,
				description: p.description,
				address: p.address,
				website: p.website,
				phone: p.phone,
				location: { lat: p.lat, lng: p.lng },
				attributes: p.attributes,
				tagSlugs: p.tags.map((t) => t.slug),
			};
		}
	});
});

async function decide(decision: 'APPROVED' | 'REJECTED') {
	busy = true;
	try {
		await staff.review(id, decision, note);
		toasts.push('success', decision === 'APPROVED' ? 'Applied' : 'Rejected');
		goto(`/staff/${communityId}`);
	} finally {
		busy = false;
	}
}
</script>

<PageHeader title={s ? suggestionTypeLabels[s.type] : 'Suggestion'} subtitle={s?.place?.name} back="/staff/{communityId}" />

{#if !s}<Spinner />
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
				<ul class="mt-1 list-inside list-disc">{#each s.duplicates as d (d.id)}<li>{d.name} ({Math.round(d.distanceKm * 1000)} m)</li>{/each}</ul>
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
