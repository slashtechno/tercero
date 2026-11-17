<script lang="ts">
// Renders a Lucide icon by registry name (see icons.ts). Lucide marks it aria-hidden. Unknown names show a pin.
import { icons } from './icons.ts';

let { name, class: cls = 'size-4' }: { name: string; class?: string } = $props();
const Glyph = $derived((icons as Record<string, (typeof icons)['pin']>)[name] ?? icons.pin);
</script>

<Glyph class={cls} />
