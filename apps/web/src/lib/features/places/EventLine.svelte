<script lang="ts">
// One line about a place: which place, what happened, who did it (when that is not clear from the page), and when.
import { page } from '$app/state';
import { fromHere } from '$features/staff/back.ts';
import PersonLink from '$features/staff/PersonLink.svelte';
import { timeAgo } from '$lib/format/time.ts';
import { TextLink } from '$ui';

let {
	place,
	what,
	at,
	actor,
}: {
	place: { id: string; name: string };
	what: string;
	at: string;
	actor?: { id: string; displayName: string } | null;
} = $props();
</script>

<p class="p-3 text-sm">
	<TextLink href="/staff/places/{place.id}?{fromHere(page.url)}">{place.name}</TextLink>
	<span class="text-ink-muted">· {what}{#if actor !== undefined}{' by '}<PersonLink person={actor} none="system" />{/if} · {timeAgo(at)}</span>
</p>
