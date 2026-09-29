// Idempotent seed: categories from the registry + one demo community. Safe to re-run.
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

await db.community.upsert({
	where: { slug: 'demo' },
	create: {
		slug: 'demo',
		name: 'Demo City',
		description: 'Sample community for local development.',
		lat: 37.7749,
		lng: -122.4194,
		radiusKm: 30,
	},
	update: {},
});

console.log(`seeded ${categorySeeds.length} categories and the demo community`);
await db.$disconnect();
