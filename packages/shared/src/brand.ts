/**
 * The app's name and the words built on it. Web code reads these instead of typing the name,
 * so a rename is one edit here (plus the files listed in docs/development.md → Rename the app).
 * `slug` is lowercase and URL-safe. It prefixes browser storage keys and sets the mobile link scheme.
 */
export const brand = {
	name: 'Tercero',
	slug: 'tercero',
	tagline: 'Find your third place',
	description:
		'Third places near you: cafés, libraries and parks, with their hours, Wi-Fi and outlets, kept up to date by the people who go there.',
} as const;
