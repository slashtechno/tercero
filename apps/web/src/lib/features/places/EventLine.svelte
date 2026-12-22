<script lang="ts">
// One line about a place: which place, what happened, who did it (when that is not clear from the page), and when.
import { page } from '$app/state';
import { fromHere } from '$features/staff/back.ts';
import PersonLink from '$features/staff/PersonLink.svelte';
import type { Person } from '$features/staff/person.ts';
import { TextLink, Time } from '$ui';

let {
	place,
	what,
	at,
	actor,
}: {
	place: { id: string; name: string };
	what: string;
	at: string;
	actor?: Person | null;
} = $props();
</script>

<p class="p-3 text-sm">
	<TextLink href="/staff/places/{place.id}?{fromHere(page.url)}">{place.name}</TextLink>
	<span class="text-ink-muted">· {what}{#if actor !== undefined}{' by '}<PersonLink person={actor} none="system" />{/if} · <Time at={at} /></span>
</p>
