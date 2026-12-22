<script lang="ts">
// The logo and name. Leads to the last city, or to the landing page for a new visitor (see communities/home.ts).
import { brand } from '@tercero/shared';

let { class: cls }: { class: string } = $props();
</script>

<a href="/" class="items-center gap-2 font-semibold {cls}"><img src="/favicon.svg" alt="" class="size-7" />{brand.name}</a>
