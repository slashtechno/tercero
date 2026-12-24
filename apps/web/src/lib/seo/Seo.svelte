<script lang="ts">
// The one place page tags are written: title, description, canonical URL, Open Graph, Twitter card and JSON-LD.
// Every public page renders this instead of its own <svelte:head>.
import { brand } from '@tercero/shared';
import { JsonLd, type JsonLdProps, MetaTags } from 'svelte-meta-tags';
import { PUBLIC_WEB_ORIGIN } from '$env/static/public';
import { absoluteUrl, clip, pageTitle, shareSize } from './site.ts';

type Props = {
	/** Full title (use `pageTitle(...)`). */
	title?: string;
	description?: string;
	/** Path on this site, such as `/c/x/p/y`. Becomes the canonical and share URL. Omit on pages crawlers should skip. */
	path?: string;
	/** A photo for link previews, with an absolute URL. Without one, the preview shows the page's `card`. */
	image?: { url: string; alt: string; width: number; height: number };
	/** Path of a picture this site draws (a `share.png` route). Without one, the preview shows the logo. */
	card?: string;
	/** Keep the page out of search results. */
	noindex?: boolean;
	/** schema.org data, for example from `placeJsonLd`. */
	schema?: JsonLdProps['schema'];
};

const {
	title = pageTitle(),
	description = brand.description,
	path,
	card,
	image = {
		url: absoluteUrl(PUBLIC_WEB_ORIGIN, card ?? '/share.png'),
		alt: card ? title : `${brand.name} logo`,
		...shareSize,
	},
	noindex = false,
	schema,
}: Props = $props();
const url = $derived(path === undefined ? undefined : absoluteUrl(PUBLIC_WEB_ORIGIN, path));
const text = $derived(clip(description));
</script>

<MetaTags
	{title}
	description={text}
	canonical={noindex ? undefined : url}
	robots={noindex ? 'noindex, nofollow' : 'index, follow'}
	openGraph={{
		type: 'website',
		url,
		title,
		description: text,
		siteName: brand.name,
		images: [image],
	}}
	twitter={{ cardType: 'summary_large_image' }}
/>
{#if schema && !noindex}<JsonLd {schema} />{/if}
