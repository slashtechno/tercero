<script lang="ts">
// The gate and the title of every page under /staff. The pages themselves can assume the role.
import { RequireRole } from '$lib/auth';
import Seo from '$lib/seo/Seo.svelte';
import { pageTitle } from '$lib/seo/site.ts';

const { children } = $props();
</script>

<Seo title={pageTitle('Staff')} noindex />

<RequireRole role="MODERATOR" denied={{ title: 'Moderators only', body: 'An admin can make you a moderator.' }}>{@render children()}</RequireRole>
