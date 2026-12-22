<script lang="ts">
// The logo and name. Leads to the last city, or to the landing page for a new visitor (see communities/home.ts).
import { brand } from '@tercero/shared';

let { size = 'size-7', class: cls = '' }: { size?: string; class?: string } = $props();
</script>

<a href="/" class="items-center gap-2 font-semibold {cls || 'flex'}"><img src="/favicon.svg" alt="" class={size} />{brand.name}</a>
