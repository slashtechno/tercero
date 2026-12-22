<script lang="ts">
// The gate and the title of every page under /admin. The pages themselves can assume the role.
import { RequireRole } from '$lib/auth';
import Seo from '$lib/seo/Seo.svelte';
import { pageTitle } from '$lib/seo/site.ts';

const { children } = $props();
</script>

<Seo title={pageTitle('Admin')} noindex />

<RequireRole role="ADMIN" denied={{ title: 'Admins only' }}>{@render children()}</RequireRole>
