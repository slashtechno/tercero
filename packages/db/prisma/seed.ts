// Idempotent seed: categories from the registry + one demo community with a few places. Safe to re-run.
import { categorySeeds } from '@tercero/shared';
import { getDb } from '../src/client.ts';

const db = getDb();

for (const [i, c] of categorySeeds.entries()) {
	await db.category.upsert({
		where: { slug: c.slug },
		create: { slug: c.slug, name: c.name, icon: c.icon, sortOrder: i },
		update: { name: c.name, icon: c.icon, sortOrder: i },
	});
}

const demo = await db.community.upsert({
	where: { slug: 'demo' },
	create: {
		slug: 'demo',
		name: 'Demo City',
		description: 'Sample community for local development.',
		lat: 37.7749,
		lng: -122.4194,
		radiusKm: 30,
		timezone: 'America/Los_Angeles',
	},
	update: { timezone: 'America/Los_Angeles' },
});

// Demo places (written directly, so they have no history events; real places come from suggestions).
const weekdays = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
const every = (open: string, close: string) =>
	Object.fromEntries(weekdays.map((d) => [d, [{ open, close }]]));
const demoPlaces = [
	{
		slug: 'mission-branch-library',
		name: 'Mission Branch Library',
		category: 'library',
		description: 'Quiet public library with study tables and free Wi-Fi.',
		address: '300 Bartlett St',
		lat: 37.7502,
		lng: -122.4193,
		attributes: { wifi: true, restroom: true, outlets: true, price: 'free', noise: 'quiet' },
		hours: { ...every('10:00', '18:00'), sun: [] },
	},
	{
		slug: 'dolores-park',
		name: 'Dolores Park',
		category: 'park',
		description: 'Sunny hillside park with city views.',
		address: 'Dolores St & 19th St',
		lat: 37.7596,
		lng: -122.4269,
		attributes: { restroom: true, setting: 'outdoor', price: 'free', noise: 'lively' },
		hours: every('06:00', '22:00'),
	},
	{
		slug: 'night-owl-cafe',
		name: 'Night Owl Café',
		category: 'cafe',
		description: 'Late-night café with long tables.',
		address: '1200 Valencia St',
		lat: 37.7545,
		lng: -122.4211,
		attributes: { wifi: true, outlets: true, price: 'low', purchaseRequired: true, food: 'snacks' },
		hours: every('18:00', '02:00'),
	},
];
for (const p of demoPlaces) {
	const { category, ...fields } = p;
	const categoryId = (await db.category.findUniqueOrThrow({ where: { slug: category } })).id;
	await db.place.upsert({
		where: { communityId_slug: { communityId: demo.id, slug: p.slug } },
		create: { ...fields, communityId: demo.id, categoryId, verifiedAt: new Date() },
		update: {},
	});
}

console.log(
	`seeded ${categorySeeds.length} categories, the demo community and ${demoPlaces.length} places`,
);
await db.$disconnect();
