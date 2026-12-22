<script lang="ts">
// The logo and name, linking to the welcome page.
import { brand } from '@tercero/shared';

let { size = 'size-7', class: cls = '' }: { size?: string; class?: string } = $props();
</script>

<a href="/welcome" class="items-center gap-2 font-semibold {cls || 'flex'}"><img src="/favicon.svg" alt="" class={size} />{brand.name}</a>
