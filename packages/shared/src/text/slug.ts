export function slugify(input: string): string {
	return input
		.normalize('NFKD')
		.replace(/[̀-ͯ]/g, '')
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '')
		.slice(0, 64);
}

/** Appends -2, -3, … until `exists` returns false. */
export async function uniqueSlug(base: string, exists: (slug: string) => Promise<boolean>) {
	const root = slugify(base) || 'place';
	let candidate = root;
	for (let n = 2; await exists(candidate); n++) candidate = `${root}-${n}`;
	return candidate;
}
