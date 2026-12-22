<script lang="ts">
// Who sent a suggestion, and once it is decided, who decided it. One sentence when that is the same person.
import PersonLink from '$features/staff/PersonLink.svelte';
import type { StaffSuggestion } from '$lib/api/types.ts';
import { StatusBadge, Time } from '$ui';
import { recordText } from './record.ts';

let { suggestion: s }: { suggestion: StaffSuggestion } = $props();
const samePerson = $derived(!!s.reviewedBy && s.reviewedBy.id === s.submittedBy?.id);
</script>

<p class="text-sm text-ink-muted">
	{#if s.status !== 'PENDING'}<StatusBadge status={s.status} corrected={!!s.appliedPayload} />{/if}
	{#if samePerson && s.reviewedAt}
		Sent and reviewed by <PersonLink person={s.reviewedBy} /> · <Time at={s.reviewedAt} />
	{:else}
		Sent by <PersonLink person={s.submittedBy} />{#if s.status === 'PENDING' && s.submitterRecord}{' '}({recordText(s.submitterRecord)}){/if} · <Time at={s.createdAt} />
		{#if s.reviewedAt}<br />Reviewed by <PersonLink person={s.reviewedBy} none="automatic review" /> · <Time at={s.reviewedAt} />{/if}
	{/if}
</p>
