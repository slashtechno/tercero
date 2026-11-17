<script lang="ts">
// Page-level loading indicator, centred on its own row. Inside a button, use `Button loading` instead.
import Icon from './Icon.svelte';
</script>

<div class="flex justify-center py-10" role="status" aria-label="Loading"><Icon name="spinner" class="size-6 animate-spin text-brand" /></div>
