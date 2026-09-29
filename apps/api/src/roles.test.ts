import { getDb } from '@tercero/db';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

// The tier routers are the only authorization gates; this checks they are mounted with the right roles.
// Uses the dev auth provider (x-dev-user header) and a real database; skipped without DATABASE_URL.
const hasDb = Boolean(process.env.DATABASE_URL);
process.env.AUTH_PROVIDER = 'dev';
process.env.NODE_ENV = 'test';

describe.skipIf(!hasDb)('role gates', async () => {
	const { app } = await import('./app.ts');
	const stamp = Date.now();
	const member = `roles-member-${stamp}`;
	const moderator = `roles-mod-${stamp}`;
	const as = (user: string, path: string) => app.request(path, { headers: { 'x-dev-user': user } });

	beforeAll(async () => {
		await as(member, '/me');
		await as(moderator, '/me');
		await getDb().user.updateMany({
			where: { authSubject: moderator },
			data: { role: 'MODERATOR' },
		});
	});
	afterAll(async () => {
		await getDb().user.deleteMany({ where: { authSubject: { in: [member, moderator] } } });
	});

	it('keeps members out of /staff', async () => {
		expect((await as(member, '/staff/suggestions')).status).toBe(403);
	});
	it('lets moderators into /staff but not /admin', async () => {
		expect((await as(moderator, '/staff/suggestions')).status).toBe(200);
		expect((await as(moderator, '/admin/users')).status).toBe(403);
	});
});
