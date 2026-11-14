import { PUBLIC_WEB_ORIGIN } from '$env/static/public';
import { createApi, unwrap } from '$lib/api/client.ts';
import { sitemapLimit, sitemapXml } from '$lib/seo/crawl.ts';
import { absoluteUrl } from '$lib/seo/site.ts';

/** Every community page and every published place, read from the public API. */
export async function GET({ fetch }) {
	const api = createApi(fetch);
	const urls = [absoluteUrl(PUBLIC_WEB_ORIGIN, '/'), absoluteUrl(PUBLIC_WEB_ORIGIN, '/explore')];
	const communities = await unwrap(api.public.communities.$get());
	for (const c of communities) {
		urls.push(absoluteUrl(PUBLIC_WEB_ORIGIN, `/c/${c.slug}`));
		let cursor: string | undefined;
		do {
			const page = await unwrap(
				api.public.communities[':communitySlug'].places.$get({
					param: { communitySlug: c.slug },
					query: { limit: '100', cursor },
				}),
			);
			for (const p of page.items)
				urls.push(absoluteUrl(PUBLIC_WEB_ORIGIN, `/c/${c.slug}/p/${p.slug}`));
			cursor = page.nextCursor ?? undefined;
		} while (cursor && urls.length < sitemapLimit);
	}
	return new Response(sitemapXml(urls), {
		headers: {
			'content-type': 'application/xml; charset=utf-8',
			'cache-control': 'public, s-maxage=3600, stale-while-revalidate=86400',
		},
	});
}
