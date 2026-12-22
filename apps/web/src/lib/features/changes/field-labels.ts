import { factAnswer, factKeys, type PlacePatch } from '@tercero/shared';

/** What each field of a place is called on screen, in reading order. Facts carry their own labels (`factKeys`). */
export const fieldLabels: Record<string, string> = {
	name: 'Name',
	categorySlug: 'Category',
	location: 'Location',
	description: 'Description',
	address: 'Address',
	website: 'Website',
	phone: 'Phone',
	tagSlugs: 'Tags',
	hours: 'Hours',
};

/** The labels of everything a change sets, in reading order: ["Hours", "Wi-Fi"]. */
export function changedLabels({ attributes, ...fields }: PlacePatch): string[] {
	return [
		...Object.entries(fieldLabels).flatMap(([key, label]) => (key in fields ? [label] : [])),
		...factKeys
			.filter((f) => attributes && factAnswer(f.key, attributes[f.key]) !== undefined)
			.map((f) => f.label),
	];
}
