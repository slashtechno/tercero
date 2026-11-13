<script lang="ts">
import { page } from '$app/state';
import { safeNext } from '$lib/auth';
import { authUi } from '$lib/auth/providers/index.ts';
import { PageHeader } from '$ui';

const next = $derived(safeNext(page.url));
</script>

<svelte:head><title>Create account · Tercero</title></svelte:head>

<PageHeader title="Create account" back="/" />
<authUi.Form mode="sign-up" {next} />
