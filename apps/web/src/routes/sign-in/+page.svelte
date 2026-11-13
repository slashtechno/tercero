<script lang="ts">
import { brand } from '@tercero/shared';
import { goto } from '$app/navigation';
import { page } from '$app/state';
import { safeNext, session } from '$lib/auth';
import { authUi } from '$lib/auth/providers/index.ts';
import { PageHeader } from '$ui';

const next = $derived(safeNext(page.url));
$effect(() => {
	if (session.signedIn) goto(next, { replaceState: true });
});
</script>

<svelte:head><title>Sign in · {brand.name}</title></svelte:head>

<!-- One 400px column (the width of the sign-in card), centred, so the header lines up with the card. -->
<div class="mx-auto max-w-[25rem] sm:pt-8">
	<PageHeader title="Sign in" back="/" />
	<authUi.Form mode="sign-in" {next} />
</div>
