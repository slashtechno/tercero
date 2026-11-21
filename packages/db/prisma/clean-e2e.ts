// Removes what the browser tests (`bun run e2e`) create: places and suggestions named "E2E …", and the test members.
// The test admin stays, because the next run needs it. Local development only.
import { getDb } from '../src/client.ts';

const db = getDb();
const suggestions = await db.suggestion.deleteMany({
	where: { payload: { path: ['name'], string_starts_with: 'E2E ' } },
});
const places = await db.place.deleteMany({ where: { name: { startsWith: 'E2E ' } } });
const users = await db.user.deleteMany({
	where: { authProvider: 'dev', authSubject: { startsWith: 'e2e-member-' } },
});
console.log(
	`✔ removed ${places.count} test places, ${suggestions.count} suggestions and ${users.count} test members`,
);
await db.$disconnect();
