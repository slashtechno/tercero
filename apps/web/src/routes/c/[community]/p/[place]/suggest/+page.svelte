<script lang="ts">
import { hasRole } from '@tercero/authz';
import { goto } from '$app/navigation';
import { placeHref } from '$features/places/href.ts';
import PlaceEditor from '$features/places/PlaceEditor.svelte';
import { sendSuggestion } from '$features/suggestions/send.ts';
import { RequireRole } from '$lib/auth';
import { me } from '$lib/auth/me.svelte.ts';
import { Busy } from '$lib/forms/busy.svelte.ts';
import Seo from '$lib/seo/Seo.svelte';
import { pageTitle } from '$lib/seo/site.ts';
import { Button, Field, MarkdownInput, PageHeader, Tabs } from '$ui';

const { data } = $props();
const place = $derived(data.place);
const path = $derived(placeHref({ ...place, community: data.community }));
const title = $derived(hasRole(me.principal, 'MODERATOR') ? 'Edit' : 'Suggest a change');
let tab = $state('update');
let reason = $state('');
const busy = new Busy();

async function done(saved?: Parameters<typeof placeHref>[0]) {
	await goto(saved ? placeHref(saved) : path, { invalidateAll: true });
}
async function submitClosed(e: SubmitEvent) {
	e.preventDefault();
	await busy.run(async () => {
		await sendSuggestion({
			type: 'REPORT_CLOSED',
			placeId: place.id,
			payload: { reason },
			note: '',
		});
		await goto(path);
	});
}
</script>

<Seo title={pageTitle(title, place.name)} noindex />

<PageHeader {title} subtitle={place.name} back={path} />

<RequireRole role="MEMBER" reason="suggest">
	<Tabs tabs={[{ key: 'update', label: 'Details' }, { key: 'closed', label: 'Report closed' }]} bind:active={tab}>
	<!-- Both forms stay mounted so switching tabs keeps what was typed. -->
	<div class:hidden={tab !== 'update'}>
		<PlaceEditor {place} ondone={done} />
	</div>
	<form onsubmit={submitClosed} class="space-y-4" class:hidden={tab !== 'closed'}>
		<Field label="What happened?"><MarkdownInput bind:value={reason} required minlength={3} maxlength={500} placeholder="Permanently closed, moved, became a private space…" /></Field>
		<Button type="submit" loading={busy.now} class="w-full">Report closed</Button>
	</form>
	</Tabs>
</RequireRole>
