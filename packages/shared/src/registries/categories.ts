/**
 * Category registry — seed data for the Category table and the canonical list of slugs.
 * Categories live in the DB (admins can add more at runtime); this list is what `db:seed` upserts
 * and what the triage classifier offers as choices. Keep ≤ 20 entries (System One models degrade past that).
 */
export const categorySeeds = [
	{ slug: 'cafe', name: 'Café', icon: 'coffee' },
	{ slug: 'library', name: 'Library', icon: 'book' },
	{ slug: 'park', name: 'Park / green space', icon: 'tree' },
	{ slug: 'community-center', name: 'Community center', icon: 'users' },
	{ slug: 'coworking', name: 'Coworking space', icon: 'laptop' },
	{ slug: 'makerspace', name: 'Makerspace / workshop', icon: 'wrench' },
	{ slug: 'game-hobby', name: 'Game / hobby shop', icon: 'dice' },
	{ slug: 'bookstore', name: 'Bookstore', icon: 'bookmark' },
	{ slug: 'plaza', name: 'Plaza / public square', icon: 'landmark' },
	{ slug: 'trail', name: 'Trail / trailhead', icon: 'mountain' },
	{ slug: 'courts-fields', name: 'Courts and fields', icon: 'ball' },
	{ slug: 'recreation', name: 'Recreation center / gym', icon: 'ball' },
	{ slug: 'religious', name: 'Religious / spiritual', icon: 'building' },
	{ slug: 'bar-pub', name: 'Bar / pub', icon: 'glass' },
	{ slug: 'other', name: 'Other', icon: 'pin' },
] as const;
