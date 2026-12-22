/** Add to a link so Back on the opened page returns here, with the same tab and filters: `?${fromHere(page.url)}`. */
export const fromHere = (url: URL) => `from=${encodeURIComponent(url.pathname + url.search)}`;

/** Where Back leads on a staff page: where it was opened from, else `fallback`. Only staff and admin pages count. */
export function staffBack(url: URL, fallback: string): string {
	const from = url.searchParams.get('from') ?? '';
	return /^\/(staff|admin)([/?]|$)/.test(from) ? from : fallback;
}
