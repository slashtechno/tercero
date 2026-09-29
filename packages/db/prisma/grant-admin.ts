// Bootstrap: promote a user to ADMIN by auth subject. `bun run db:grant-admin <subject>`
// (subject = Clerk user id, or the dev name when AUTH_PROVIDER=dev). The user must have signed in once,
// except with `--create-dev`, which creates a dev-provider user row (local/e2e only).
import { getDb } from '../src/client.ts';

const args = process.argv.slice(2);
const subject = args.find((a) => !a.startsWith('--'));
const createDev = args.includes('--create-dev');
if (!subject) {
	console.error('usage: bun run db:grant-admin <auth subject> [--create-dev]');
	process.exit(1);
}
const db = getDb();
if (createDev) {
	await db.user.upsert({
		where: { authProvider_authSubject: { authProvider: 'dev', authSubject: subject } },
		create: {
			authProvider: 'dev',
			authSubject: subject,
			displayName: subject,
			role: 'ADMIN',
		},
		update: { role: 'ADMIN' },
	});
	console.log(`✔ dev user ${subject} is an admin`);
} else {
	const { count } = await db.user.updateMany({
		where: { authSubject: subject },
		data: { role: 'ADMIN' },
	});
	console.log(
		count
			? `✔ ${subject} is now an admin`
			: `✖ no user with subject "${subject}" (they must sign in first)`,
	);
}
await db.$disconnect();
