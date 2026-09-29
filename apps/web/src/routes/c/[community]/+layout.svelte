<script lang="ts">
import { onMount } from 'svelte';
import { lastCommunity } from '$features/communities/store.ts';

const { data, children } = $props();
onMount(() => lastCommunity.set(data.community.slug));
</script>

{@render children()}
