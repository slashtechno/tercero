<script lang="ts">
// Renders a Lucide icon by registry name (see icons.ts). Lucide marks it aria-hidden.
import type { IconName } from '@tercero/shared';
import { icons } from './icons.ts';

let { name, class: cls = 'size-4' }: { name: IconName; class?: string } = $props();
const Glyph = $derived(icons[name]);
</script>

<Glyph class={cls} />
