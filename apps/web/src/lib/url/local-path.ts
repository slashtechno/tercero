/**
 * `path` when it leads to a page on this site, else null. For a path that came from a link. The browser's own parser
 * decides, because it also reads "/\evil.com" and a "//" with a tab inside as another site.
 */
export function localPath(path: string | null, here: URL): string | null {
	if (!path?.startsWith('/') || !URL.canParse(path, here)) return null;
	const { origin, pathname, search, hash } = new URL(path, here);
	return origin === here.origin && !pathname.startsWith('//') ? pathname + search + hash : null;
}
