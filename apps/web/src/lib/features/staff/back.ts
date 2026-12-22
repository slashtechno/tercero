/** Add to a link so Back on the opened page returns here, with the same tab and filters: `?${fromHere(page.url)}`. */
export function fromHere(url: URL) {
	const here = new URL(url);
	// Each step carries the one before it. Drop the oldest ones before the link gets too long.
	if (here.search.length > 500) here.searchParams.delete('from');
	return `from=${encodeURIComponent(here.pathname + here.search)}`;
}

/** Where Back leads on a staff page: where it was opened from, else `fallback`. Only staff and admin pages count. */
export function staffBack(url: URL, fallback: string): string {
	const from = url.searchParams.get('from') ?? '';
	return /^\/(staff|admin)([/?]|$)/.test(from) ? from : fallback;
}
