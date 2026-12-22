<script lang="ts">
// A row that opens a city, with how many places it has (or how many match).
import type { Community } from '$lib/api/types.ts';
import { plural } from '$lib/format/text.ts';
import { Icon } from '$ui';

let {
	city,
	places,
	search = '',
}: { city: Community; places: number /** Filters to keep. */; search?: string } = $props();
</script>

<a href="/c/{city.slug}{search}" class="flex min-h-11 items-center gap-2 px-3 text-sm hover:bg-surface-muted">
	<Icon name="pin" class="size-4 shrink-0 text-ink-muted" /><span class="min-w-0 flex-1 truncate font-medium">{city.name}</span>
	<span class="text-ink-muted">{plural(places, 'place')}</span>
</a>
