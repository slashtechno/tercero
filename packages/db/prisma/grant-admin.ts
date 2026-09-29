// Bootstrap: promote a user to global ADMIN by auth subject. `bun run db:grant-admin <subject>`
// (subject = Clerk user id, or the dev name when AUTH_PROVIDER=dev). The user must have signed in once.
import { getDb } from '../src/client.ts';

const subject = process.argv[2];
if (!subject) {
	console.error('usage: bun run db:grant-admin <auth subject>');
	process.exit(1);
}
const db = getDb();
const { count } = await db.user.updateMany({
	where: { authSubject: subject },
	data: { globalRole: 'ADMIN' },
});
console.log(
	count
		? `✔ ${subject} is now a global admin`
		: `✖ no user with subject "${subject}" (they must sign in first)`,
);
await db.$disconnect();
