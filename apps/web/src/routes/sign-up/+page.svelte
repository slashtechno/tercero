<script lang="ts">
import { brand } from '@tercero/shared';
import { page } from '$app/state';
import { safeNext } from '$lib/auth';
import { authUi } from '$lib/auth/providers/index.ts';
import { PageHeader } from '$ui';

const next = $derived(safeNext(page.url));
</script>

<svelte:head><title>Create account · {brand.name}</title></svelte:head>

<!-- One 400px column (the width of the sign-in card), centred, so the header lines up with the card. -->
<div class="mx-auto max-w-[25rem] sm:pt-8">
	<PageHeader title="Create account" back="/" />
	<authUi.Form mode="sign-up" {next} />
</div>
