/** Paths that crawlers must skip: private areas and pages that only make sense signed in. */
/** Those pages render only in the browser, so a `noindex` tag cannot reach crawlers; robots.txt is what keeps them out. */
export const privatePaths = [
	'/me',
	'/staff',
	'/admin',
	'/sign-in',
	'/sign-up',
	'/c/*/suggest',
	'/c/*/p/*/suggest',
];

export function robotsTxt(origin: string): string {
	return [
		'User-agent: *',
		...privatePaths.map((p) => `Disallow: ${p}`),
		'',
		`Sitemap: ${origin.replace(/\/$/, '')}/sitemap.xml`,
		'',
	].join('\n');
}

const escapeXml = (s: string) =>
	s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** The sitemap protocol allows 50,000 URLs per file. */
export const sitemapLimit = 50_000;

export function sitemapXml(urls: string[]): string {
	const rows = urls.slice(0, sitemapLimit).map((u) => `<url><loc>${escapeXml(u)}</loc></url>`);
	return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rows.join('\n')}\n</urlset>\n`;
}
