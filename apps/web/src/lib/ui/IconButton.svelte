<script lang="ts">
// A round icon-only button, for controls that float over a map or sit beside a search box.
// `label` is required: it is the accessible name and the hover tip.
import type { IconName } from '@tercero/shared';
import Icon from './Icon.svelte';

let {
	icon,
	label,
	onclick,
	busy = false,
	class: cls = '',
}: {
	icon: IconName;
	label: string;
	onclick?: () => void;
	busy?: boolean;
	class?: string;
} = $props();

const base =
	'relative inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-ink shadow-md transition hover:bg-surface-muted disabled:opacity-60';
</script>

<button type="button" {onclick} disabled={busy} aria-label={label} title={label} class="{base} {cls}">
	<Icon name={busy ? 'spinner' : icon} class="size-5 {busy ? 'animate-spin' : ''}" />
</button>
