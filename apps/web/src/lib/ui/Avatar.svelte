<script lang="ts">
import { cn } from './cn.ts';

// The first letter of a name in a colored shape. Round on the brand color by default; `color` and `square` give a tile.
let {
	name,
	color,
	square = false,
	class: cls = 'size-12 text-lg',
}: { name: string; color?: string; square?: boolean; class?: string } = $props();
</script>

<span
	class={cn('flex shrink-0 items-center justify-center font-semibold text-white', square ? 'rounded-lg' : 'rounded-full', !color && 'bg-brand', cls)}
	style={color ? `background:${color}` : undefined}
	aria-hidden="true">{name.slice(0, 1).toUpperCase()}</span>
