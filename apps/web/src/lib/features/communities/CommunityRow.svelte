<script lang="ts">
import type { Community } from '$lib/api/types.ts';
import { plural } from '$lib/format/text.ts';
import { Avatar, Icon } from '$ui';
import { categoryColor } from '$ui/categoryColor.ts';

// A community as a link: its name, place count and description. `row` fits inside a divided list (with an avatar);
// `card` stands alone.
let { community: c, variant = 'row' }: { community: Community; variant?: 'row' | 'card' } =
	$props();
</script>

<a
	href="/c/{c.slug}"
	class="flex items-center gap-3 {variant === 'card' ? 'rounded-card border border-line bg-surface p-4 hover:border-brand' : 'min-h-16 p-3 hover:bg-canvas'}"
>
	{#if variant === 'row'}<Avatar name={c.name} square color={categoryColor(c.slug)} />{/if}
	<span class="min-w-0 flex-1">
		<span class="block truncate font-medium">{c.name}</span>
		<span class="block truncate text-sm text-ink-muted">{c._count.places ? plural(c._count.places, 'place') : 'No places yet'}{c.description ? ` · ${c.description}` : ''}</span>
	</span>
	<Icon name="chevron-right" class="size-5 shrink-0 text-ink-muted" />
</a>
