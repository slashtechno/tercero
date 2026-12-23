import type { IconName } from './icons.ts';

/** Colours for the tile and the pin, like the lines of a metro. White text on each has a contrast above 4.5:1. */
const sign = {
	orange: '#b45309',
	blue: '#1d4ed8',
	green: '#15803d',
	purple: '#7e22ce',
	red: '#be123c',
	teal: '#0e7490',
	gold: '#a16207',
	grey: '#374151',
} as const;

/**
 * The kinds of place, in the order the form shows them. This list is the whole system: a place stores the slug, and
 * the name, icon and colour are looked up here. To add one, add a line. Rename freely, but keep the slug: it is stored.
 * To remove one, also write a migration that moves its places to another category.
 */
export const categories = [
	{ slug: 'cafe', name: 'Café', icon: 'coffee', color: sign.teal },
	{ slug: 'restaurant', name: 'Restaurant', icon: 'utensils', color: sign.red },
	{ slug: 'dessert', name: 'Dessert / ice cream shop', icon: 'ice-cream', color: sign.gold },
	{ slug: 'bar-pub', name: 'Bar / pub', icon: 'glass', color: sign.purple },
	{ slug: 'library', name: 'Library', icon: 'book', color: sign.purple },
	{ slug: 'bookstore', name: 'Bookstore', icon: 'bookmark', color: sign.orange },
	{ slug: 'park', name: 'Park / green space', icon: 'tree', color: sign.green },
	{ slug: 'plaza', name: 'Plaza / public square', icon: 'landmark', color: sign.red },
	{ slug: 'trail', name: 'Trail / trailhead', icon: 'mountain', color: sign.gold },
	{ slug: 'courts-fields', name: 'Courts and fields', icon: 'ball', color: sign.gold },
	{ slug: 'recreation', name: 'Recreation center / gym', icon: 'ball', color: sign.green },
	{ slug: 'community-center', name: 'Community center', icon: 'users', color: sign.blue },
	{ slug: 'coworking', name: 'Coworking space', icon: 'laptop', color: sign.teal },
	{ slug: 'makerspace', name: 'Makerspace / workshop', icon: 'wrench', color: sign.green },
	{ slug: 'game-hobby', name: 'Game / hobby shop', icon: 'dice', color: sign.grey },
	{ slug: 'museum', name: 'Museum / gallery', icon: 'palette', color: sign.purple },
	{ slug: 'theater', name: 'Theater / cinema', icon: 'drama', color: sign.blue },
	{ slug: 'religious', name: 'Religious / spiritual', icon: 'building', color: sign.purple },
	{ slug: 'other', name: 'Other', icon: 'pin', color: sign.orange },
] as const satisfies readonly { slug: string; name: string; icon: IconName; color: string }[];

export type Category = (typeof categories)[number];
export type CategorySlug = Category['slug'];
export const categorySlugs = categories.map((c) => c.slug);

const other = categories.find((c) => c.slug === 'other') as Category;

/** The category of a stored slug. One that is no longer in the list (in old history) reads as Other. */
export const categoryOf = (slug: string | undefined): Category =>
	categories.find((c) => c.slug === slug) ?? other;
