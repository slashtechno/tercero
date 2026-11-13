/** Where to go after signing in: the `?next=` path if it is same-origin ("/…", not "//…"), else the explore page. */
export function safeNext(url: URL): string {
	const next = url.searchParams.get('next');
	return next?.startsWith('/') && !next.startsWith('//') && !next.startsWith('/\\')
		? next
		: '/explore';
}

/** Sign-in link that brings the user back to `url` afterwards. */
export function signInHref(url: URL): string {
	return `/sign-in?next=${encodeURIComponent(url.pathname + url.search)}`;
}
