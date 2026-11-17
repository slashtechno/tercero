import slug from '@sindresorhus/slugify';

/** "Café Müller" → "cafe-mueller". Transliterates Cyrillic, Greek and similar; scripts it cannot (CJK) give "". Max 64 characters. */
export function slugify(input: string): string {
	return slug(input, { decamelize: false }).slice(0, 64).replace(/-+$/, '');
}

/** Appends -2, -3, … until `exists` returns false. */
export async function uniqueSlug(base: string, exists: (slug: string) => Promise<boolean>) {
	const root = slugify(base) || 'place';
	let candidate = root;
	for (let n = 2; await exists(candidate); n++) candidate = `${root}-${n}`;
	return candidate;
}
