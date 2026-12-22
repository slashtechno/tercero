<script lang="ts">
// How a review of a suggestion or photo stands, with the same colour everywhere.
import type { SuggestionStatus } from '@tercero/shared';
import Badge from './Badge.svelte';

let { status, corrected = false }: { status: SuggestionStatus; corrected?: boolean } = $props();
const tones = {
	PENDING: 'warn',
	APPROVED: 'brand',
	REJECTED: 'danger',
	WITHDRAWN: 'neutral',
} as const;
</script>

<Badge tone={tones[status]}>{status.toLowerCase()}{corrected ? ' with changes' : ''}</Badge>
