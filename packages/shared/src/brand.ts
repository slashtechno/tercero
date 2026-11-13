/**
 * The app's name and the words built on it. Web code reads these instead of typing the name,
 * so a rename is one edit here (plus the files listed in docs/development.md → Rename the app).
 * `slug` is lowercase and URL-safe. It prefixes browser storage keys and sets the mobile link scheme.
 */
export const brand = {
	name: 'Tercero',
	slug: 'tercero',
	tagline: 'Find your third space',
	description:
		'Community-curated third spaces: cafés, libraries, parks, and everywhere in between.',
} as const;
