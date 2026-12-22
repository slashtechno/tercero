<script lang="ts">
// One line about a place: which place, what happened, and when.
import { page } from '$app/state';
import { fromHere } from '$features/staff/back.ts';
import { TextLink, Time } from '$ui';

let {
	place,
	what,
	at,
}: {
	place: { id: string; name: string };
	what: string;
	at: string;
} = $props();
</script>

<p class="p-3 text-sm">
	<TextLink href="/staff/places/{place.id}?{fromHere(page.url)}">{place.name}</TextLink>
	<span class="text-ink-muted">· {what} · <Time at={at} /></span>
</p>
