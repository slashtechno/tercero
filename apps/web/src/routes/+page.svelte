<script lang="ts">
import Landing from '$features/landing/Landing.svelte';

const { data } = $props();
</script>

<Landing communities={data.communities} featured={data.featured} />
