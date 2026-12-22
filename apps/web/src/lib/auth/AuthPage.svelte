<script lang="ts">
// The sign-in and sign-up pages: the provider's form under a title.
import { page } from '$app/state';
import Seo from '$lib/seo/Seo.svelte';
import { pageTitle } from '$lib/seo/site.ts';
import { PageHeader } from '$ui';
import { safeNext } from './index.ts';
import { authUi } from './providers/index.ts';

let { title, mode }: { title: string; mode: 'sign-in' | 'sign-up' } = $props();
</script>

<Seo title={pageTitle(title)} noindex />

<!-- One 400px column (the width of the sign-in card), centred, so the header lines up with the card. -->
<div class="mx-auto max-w-[25rem] sm:pt-8">
	<PageHeader {title} back="/" />
	<authUi.Form {mode} next={safeNext(page.url)} />
</div>
