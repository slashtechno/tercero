import { PUBLIC_WEB_ORIGIN } from '$env/static/public';
import { createApi, unwrap } from '$lib/api/client.ts';
import { sitemapLimit, sitemapXml } from '$lib/seo/crawl.ts';
import { absoluteUrl } from '$lib/seo/site.ts';

/** Every community page and every published place, read from the public API. */
export async function GET({ fetch }) {
	const api = createApi(fetch);
	const addPlaces = async (slug: string) => {
		let cursor: string | undefined;
		do {
			const page = await unwrap(
				api.public.communities[':communitySlug'].places.$get({
					param: { communitySlug: slug },
					query: { limit: '100', cursor },
				}),
			);
			for (const p of page.items)
				urls.push(absoluteUrl(PUBLIC_WEB_ORIGIN, `/c/${slug}/p/${p.slug}`));
			cursor = page.nextCursor ?? undefined;
		} while (cursor && urls.length < sitemapLimit);
	};
	const urls = [absoluteUrl(PUBLIC_WEB_ORIGIN, '/'), absoluteUrl(PUBLIC_WEB_ORIGIN, '/explore')];
	// A failed call keeps the URLs gathered so far: a partial sitemap beats a 500 that crawlers report as unfetchable.
	try {
		const communities = await unwrap(api.public.communities.$get());
		for (const c of communities) {
			urls.push(absoluteUrl(PUBLIC_WEB_ORIGIN, `/c/${c.slug}`));
			await addPlaces(c.slug);
		}
	} catch (err) {
		console.error('sitemap: the API failed; serving a partial list', err);
	}
	return new Response(await sitemapXml(urls), {
		headers: {
			'content-type': 'application/xml; charset=utf-8',
			'cache-control': 'public, s-maxage=3600, stale-while-revalidate=86400',
		},
	});
}
