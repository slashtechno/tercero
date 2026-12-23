import { SitemapStream, streamToPromise } from 'sitemap';
import { absoluteUrl } from './site.ts';

/**
 * Paths that crawlers must skip: private areas and pages that only make sense signed in. They render only in the
 * browser, so a `noindex` tag cannot reach crawlers; robots.txt is what keeps them out.
 */
export const privatePaths = [
	'/me',
	'/saved',
	'/staff',
	'/admin',
	'/sign-in',
	'/sign-up',
	'/add',
	'/request-city',
	'/c/*/p/*/suggest',
];

export function robotsTxt(origin: string): string {
	return [
		'User-agent: *',
		...privatePaths.map((p) => `Disallow: ${p}`),
		'',
		`Sitemap: ${absoluteUrl(origin, '/sitemap.xml')}`,
		'',
	].join('\n');
}

/** The sitemap protocol allows 50,000 URLs per file. */
export const sitemapLimit = 50_000;

/** A sitemap.xml for `urls`. The library escapes the text and checks each URL. */
export async function sitemapXml(urls: string[]): Promise<string> {
	const stream = new SitemapStream({ hostname: new URL(urls[0] ?? 'https://localhost').origin });
	for (const url of urls.slice(0, sitemapLimit)) stream.write({ url });
	stream.end();
	return (await streamToPromise(stream)).toString();
}
