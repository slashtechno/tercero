<script lang="ts">
// A city as a link: its name and how many places it has.
import type { Community } from '$lib/api/types.ts';
import { me } from '$lib/auth/me.svelte.ts';
import { plural } from '$lib/format/text.ts';
import { Icon } from '$ui';

let {
	community: c,
	current = false,
	onclick,
}: { community: Community; current?: boolean; onclick?: () => void } = $props();
</script>

<a href="/c/{c.slug}" {onclick} aria-current={current ? 'true' : undefined} class="flex min-h-12 items-center gap-3 px-3 py-2 text-sm hover:bg-surface-muted">
	<span class="min-w-0 flex-1">
		<span class="block truncate font-medium">{c.name}</span>
		<span class="block text-ink-muted">{c._count.places ? plural(c._count.places, 'place') : 'No places yet'}{#if me.follows.has(c.id)}{' · '}Following{/if}</span>
	</span>
	<Icon name={current ? 'check' : 'chevron-right'} class="size-4 shrink-0 text-ink-muted" />
</a>
