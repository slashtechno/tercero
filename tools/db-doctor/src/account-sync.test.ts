import type { AuthProvider, ExternalIdentity } from '@tercero/auth';
import { getDb } from '@tercero/db';
import { afterAll, describe, expect, it } from 'vitest';
import { accountSyncCheck } from './account-sync.ts';

const hasDb = Boolean(process.env.DATABASE_URL);

// After a webhook outage the vendor is the source of truth: the check finds what drifted and --fix repairs it.
describe.skipIf(!hasDb)('account sync check', () => {
	const stamp = Date.now();
	const subject = (n: string) => `sync-${stamp}-${n}`;
	afterAll(async () => {
		await getDb().user.deleteMany({ where: { authSubject: { startsWith: `sync-${stamp}` } } });
	});

	it('reports and repairs deleted and changed accounts, and leaves matching ones alone', async () => {
		const db = getDb();
		const make = (n: string, email: string) =>
			db.user.create({
				data: {
					authProvider: 'test',
					authSubject: subject(n),
					displayName: n,
					firstName: n,
					email,
				},
			});
		const [same, changed, gone] = await Promise.all([
			make('same', 'same@example.test'),
			make('changed', 'old@example.test'),
			make('gone', 'gone@example.test'),
		]);

		const vendor: Record<string, ExternalIdentity> = {
			[subject('same')]: { email: 'same@example.test', firstName: 'same' },
			[subject('changed')]: { email: 'new@example.test', firstName: 'changed' },
		};
		const auth = {
			name: 'test',
			findIdentities: async (subjects: string[]) =>
				new Map(subjects.flatMap((s) => (vendor[s] ? [[s, vendor[s]] as const] : []))),
		} as unknown as AuthProvider;

		const check = accountSyncCheck(auth);
		const result = await check.run(db);
		expect(result.count).toBe(2);
		expect(result.detail).toContain('1 deleted');

		await check.fix?.(db);
		const row = (id: string) => db.user.findUniqueOrThrow({ where: { id } });
		expect((await row(same.id)).deletedAt).toBeNull();
		expect((await row(changed.id)).email).toBe('new@example.test');
		const deleted = await row(gone.id);
		expect(deleted.deletedAt).not.toBeNull();
		expect(deleted.email).toBeNull();

		expect((await accountSyncCheck(auth).run(db)).count).toBe(0);
	});

	it('deletes nothing when the provider cannot be reached', async () => {
		const db = getDb();
		const user = await db.user.create({
			data: { authProvider: 'down', authSubject: `sync-${stamp}-down`, displayName: 'Down' },
		});
		const auth = {
			name: 'down',
			findIdentities: async () => {
				throw new Error('503 from the provider');
			},
		} as unknown as AuthProvider;
		const check = accountSyncCheck(auth);
		const result = await check.run(db);
		expect(result.count).toBe(1);
		expect(result.detail).toContain('nothing was checked');
		await check.fix?.(db);
		expect((await db.user.findUniqueOrThrow({ where: { id: user.id } })).deletedAt).toBeNull();
	});

	it('is skipped without an auth provider', async () => {
		const result = await accountSyncCheck(null).run(getDb());
		expect(result.count).toBe(0);
		expect(result.detail).toContain('skipped');
	});
});
