// Reference data every deploy needs: the categories from the registry. Idempotent. Runs on every deploy
// (see `bootstrap` in packages/db/package.json). Admins may add more categories in the app; this keeps the listed ones.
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
console.log(`reference data: ${categorySeeds.length} categories`);
await db.$disconnect();
