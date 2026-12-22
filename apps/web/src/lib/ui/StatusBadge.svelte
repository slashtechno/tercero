<script lang="ts">
// How a review of a suggestion or photo stands, with the same words and colour everywhere.
import type { SuggestionStatus } from '@tercero/shared';
import Badge from './Badge.svelte';

let { status, corrected = false }: { status: SuggestionStatus; corrected?: boolean } = $props();
const looks = {
	PENDING: ['warn', 'Waiting'],
	APPROVED: ['brand', 'Approved'],
	REJECTED: ['danger', 'Rejected'],
	WITHDRAWN: ['neutral', 'Withdrawn'],
} as const;
const [tone, text] = $derived(looks[status]);
</script>

<Badge {tone}>{text}{corrected ? ' with changes' : ''}</Badge>
