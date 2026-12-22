<script lang="ts">
import type { Suggestion } from '$lib/api/types.ts';
import { Badge } from '$ui';

let { suggestion: s }: { suggestion: Pick<Suggestion, 'status' | 'appliedPayload'> } = $props();
const tones = {
	PENDING: 'warn',
	APPROVED: 'brand',
	REJECTED: 'danger',
	WITHDRAWN: 'neutral',
} as const;
</script>

<Badge tone={tones[s.status]}>{s.status.toLowerCase()}{s.appliedPayload ? ' with changes' : ''}</Badge>
