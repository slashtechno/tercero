/**
 * Every category gets one sign color, like a transit line. The color comes from the slug, so a category an
 * admin adds later gets a stable color with no extra data. All colors keep white text above 4.5:1 contrast.
 */
const signColors = [
	'#b45309',
	'#1d4ed8',
	'#15803d',
	'#7e22ce',
	'#be123c',
	'#0e7490',
	'#a16207',
	'#374151',
] as const;

export function categoryColor(slug: string): string {
	let hash = 0;
	for (const ch of slug) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
	return signColors[hash % signColors.length] as string;
}
