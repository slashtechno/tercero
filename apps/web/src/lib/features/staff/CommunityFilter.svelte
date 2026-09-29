<script lang="ts">
// Staff screens show every community; this narrows the view. It is a filter, not a permission.
import type { Community } from '$lib/api/types.ts';
import { Select } from '$ui';

let {
	communities,
	value = $bindable(''),
	allLabel = 'All communities',
}: { communities: Community[]; value?: string; allLabel?: string } = $props();
</script>

<Select bind:value options={communities.map((c) => ({ value: c.id, label: c.name }))} placeholder={allLabel} />
