import { getDb, usersRepo } from '@tercero/db';
import { afterAll, describe, expect, it } from 'vitest';
import { hasDb } from '../test-db.ts';

// Webhooks can be retried and arrive out of order after an outage.
describe.skipIf(!hasDb)('auth webhook sync', () => {
	const subject = `hook-${Date.now()}`;
	afterAll(async () => {
		await getDb().user.deleteMany({ where: { authProvider: 'test', authSubject: subject } });
	});

	it('applies an update, and ignores one that arrives after the account was deleted', async () => {
		const users = usersRepo(getDb());
		await getDb().user.create({
			data: {
				authProvider: 'test',
				authSubject: subject,
				displayName: 'Ana',
				firstName: 'Ana',
				email: 'ana@example.test',
			},
		});

		await users.syncFromProvider('test', subject, { email: 'new@example.test', firstName: 'Anna' });
		expect((await users.findByIdentity('test', subject))?.email).toBe('new@example.test');

		await users.softDeleteByIdentity('test', subject);
		await users.softDeleteByIdentity('test', subject); // a retried deletion changes nothing
		await users.syncFromProvider('test', subject, {
			email: 'late@example.test',
			firstName: 'Late',
		});

		const row = await users.findByIdentity('test', subject);
		expect(row?.deletedAt).not.toBeNull();
		expect(row?.email).toBeNull();
		expect(row?.firstName).toBe('');
	});
});
