import { PUBLIC_WEB_ORIGIN } from '$env/static/public';
import { robotsTxt } from '$lib/seo/crawl.ts';

export const GET = () =>
	new Response(robotsTxt(PUBLIC_WEB_ORIGIN), {
		headers: {
			'content-type': 'text/plain; charset=utf-8',
			'cache-control': 'public, max-age=3600',
		},
	});
