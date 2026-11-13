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

<PageHeader title="Sign in" back="/" />
<authUi.Form mode="sign-in" {next} />
