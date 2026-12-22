// Reference data for a new database: the categories from the registry. Runs on every deploy (see `bootstrap` in
// packages/db/package.json) but only fills an empty table. After that the categories belong to the admins, who rename,
// reorder and delete them in the app; a deploy must not undo that.
import { categorySeeds } from '@tercero/shared';
import { getDb } from '../src/client.ts';

const db = getDb();

if ((await db.category.count()) === 0) {
	await db.category.createMany({
		data: categorySeeds.map(({ slug, name, icon }, sortOrder) => ({ slug, name, icon, sortOrder })),
	});
	console.log(`reference data: added ${categorySeeds.length} categories`);
}
await db.$disconnect();
