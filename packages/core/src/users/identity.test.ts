import { getDb, usersRepo } from '@tercero/db';
import { afterAll, describe, expect, it } from 'vitest';
import { hasDb } from '../test-db.ts';

// First sign-in: the web app fires several requests at once, and each one tries to create the user.
describe.skipIf(!hasDb)('findOrCreateByIdentity', () => {
	const subject = `race-${Date.now()}`;
	afterAll(async () => {
		await getDb().user.deleteMany({ where: { authProvider: 'test', authSubject: subject } });
	});

	it('returns the same user to concurrent first requests', async () => {
		const users = usersRepo(getDb());
		const signIn = () =>
			users.findOrCreateByIdentity({ provider: 'test', subject }, async () => ({
				firstName: 'Ana',
			}));
		const [a, b, c] = await Promise.all([signIn(), signIn(), signIn()]);
		expect(new Set([a.id, b.id, c.id]).size).toBe(1);
	});
});
