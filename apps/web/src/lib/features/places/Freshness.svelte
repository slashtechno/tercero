<script lang="ts">
// "Last verified" + the one-tap check-in that refreshes it. Old data is called out, not hidden.

import { page } from '$app/state';
import { ApiRequestError, api, errorMessage, unwrap } from '$lib/api/client.ts';
import { session, signInHref } from '$lib/auth';
import { plural } from '$lib/format/text.ts';
import { daysSince } from '$lib/format/time.ts';
import { Busy } from '$lib/forms/busy.svelte.ts';
import { Button, Icon, Time, toasts } from '$ui';

/** Past this, the page warns that details may be out of date. */
const STALE_DAYS = 365;

let {
	placeId,
	verifiedAt,
	recentCheckIns,
}: { placeId: string; verifiedAt: string | null; recentCheckIns: number } = $props();
// svelte-ignore state_referenced_locally
let fresh = $state({ verifiedAt, recentCheckIns, done: false });
const busy = new Busy();
const stale = $derived(!fresh.verifiedAt || daysSince(fresh.verifiedAt) > STALE_DAYS);

async function confirm() {
	await busy.run(async () => {
		try {
			const r = await unwrap(api.me.places[':placeId']['check-ins'].$post({ param: { placeId } }));
			fresh = { verifiedAt: String(r.verifiedAt), recentCheckIns: r.recentCheckIns, done: true };
			toasts.push('success', 'Thanks for confirming!');
		} catch (err) {
			const already = err instanceof ApiRequestError && err.status === 409;
			if (already) fresh.done = true;
			toasts.push(already ? 'info' : 'error', errorMessage(err, 'Failed'));
		}
	});
}
</script>

<section class="flex flex-wrap items-center justify-between gap-2 rounded-card p-3 text-sm {stale ? 'bg-warn-soft text-warn' : 'bg-surface-muted'}">
	<p>
		<Icon name="check-circle" class="inline size-4" />
		{#if fresh.verifiedAt}Verified <Time at={fresh.verifiedAt} />{:else}Not verified yet{/if}{#if stale}. Details may be out of date.{/if}
		{#if fresh.recentCheckIns}<span class="text-ink-muted"> · confirmed by {plural(fresh.recentCheckIns, 'person', 'people')} recently</span>{/if}
	</p>
	{#if !fresh.done}
		{#if session.signedIn}
			<Button size="sm" variant="secondary" loading={busy.now} onclick={confirm}>I was here, still accurate</Button>
		{:else}
			<Button size="sm" variant="secondary" href={signInHref(page.url)}>Sign in to confirm</Button>
		{/if}
	{/if}
</section>
