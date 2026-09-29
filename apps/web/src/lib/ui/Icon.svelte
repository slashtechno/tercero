<script lang="ts">
// Renders an icon from the shared registry (packages/shared/src/registries/icons.ts). Unknown names show a pin.
import { iconPaths } from '@tercero/shared';

let { name, class: cls = 'size-4' }: { name: string; class?: string } = $props();
const d = $derived((iconPaths as Record<string, string>)[name] ?? iconPaths.pin);
</script>

<svg class={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
	<path {d} />
</svg>
