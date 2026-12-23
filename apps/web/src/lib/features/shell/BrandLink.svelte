<script lang="ts">
// The logo and name. Leads into the app, like the *Places* tab.
import { brand } from '@tercero/shared';

let { class: cls }: { class: string } = $props();
</script>

<a href="/c" class="items-center gap-2 font-semibold {cls}"><img src="/favicon.svg" alt="" class="size-7" />{brand.name}</a>
