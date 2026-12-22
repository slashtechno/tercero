<script lang="ts">
import type { Community } from '$lib/api/types.ts';
import { plural } from '$lib/format/text.ts';
import { Avatar, ListRow } from '$ui';
import { categoryColor } from '$ui/categoryColor.ts';

// A community as a link: its name, place count and description. `row` fits inside a divided list (with an avatar);
// `card` stands alone.
let { community: c, variant = 'row' }: { community: Community; variant?: 'row' | 'card' } =
	$props();
</script>

<ListRow
	href="/c/{c.slug}"
	title={c.name}
	detail={[c._count.places ? plural(c._count.places, 'place') : 'No places yet', c.description].filter(Boolean).join(' · ')}
	lead={variant === 'row' ? avatar : undefined}
	arrow
	class={variant === 'card' ? 'rounded-card border border-line bg-surface p-4 hover:border-brand hover:bg-surface' : ''}
/>

{#snippet avatar()}<Avatar name={c.name} square color={categoryColor(c.slug)} />{/snippet}
