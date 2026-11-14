<script lang="ts">
import { page } from '$app/state';
import { safeNext } from '$lib/auth';
import { authUi } from '$lib/auth/providers/index.ts';
import Seo from '$lib/seo/Seo.svelte';
import { pageTitle } from '$lib/seo/site.ts';
import { PageHeader } from '$ui';

const next = $derived(safeNext(page.url));
</script>

<Seo title={pageTitle('Create account')} noindex />

<!-- One 400px column (the width of the sign-in card), centred, so the header lines up with the card. -->
<div class="mx-auto max-w-[25rem] sm:pt-8">
	<PageHeader title="Create account" back="/" />
	<authUi.Form mode="sign-up" {next} />
</div>
