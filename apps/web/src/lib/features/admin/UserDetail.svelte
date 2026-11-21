<script lang="ts">
// Admin → Users → Details: what an account has done, so an admin can judge a deletion or a role change.
import { api, errorMessage, unwrap } from '$lib/api/client.ts';
import { Loading } from '$ui';

let { id }: { id: string } = $props();
const load = $derived(unwrap(api.admin.users[':id'].$get({ param: { id } })));
</script>

<div class="border-t border-line bg-surface-muted/40 px-3 py-2 text-xs text-ink-muted">
	{#await load}
		<Loading shape="detail" />
	{:then u}
		<p>Approved suggestions (trust score): <strong>{u.trustScore}</strong>. Trust grows by one for each approved suggestion and lets the triage tool approve a trusted member's simple edits.</p>
		<ul class="mt-1 grid grid-cols-2 gap-x-4 sm:grid-cols-4">
			<li>Suggestions: {u._count.suggestions}</li>
			<li>Places added: {u._count.createdPlaces}</li>
			<li>Photos: {u._count.images}</li>
			<li>Check-ins: {u._count.checkIns}</li>
			<li>Favorites: {u._count.favorites}</li>
			<li>Follows: {u._count.follows}</li>
			<li>Reviews done: {u._count.reviewedSuggestions}</li>
			<li>History entries: {u._count.placeEvents}</li>
		</ul>
	{:catch err}
		<p class="text-danger">{errorMessage(err, 'Couldn’t load details')}</p>
	{/await}
</div>
