import type { AuthProvider, ExternalIdentity } from '@tercero/auth';
import { getDb } from '@tercero/db';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { type Ctx, createCtx } from '../context.ts';
import { hasDb, placeInput } from '../test-db.ts';
import { accountDeletedAtProvider, deleteAccount, resolveCaller, setUserRole } from './service.ts';

/** An auth vendor that records what we ask of it and can be told to fail. */
function fakeAuth() {
	const calls = { fetchIdentity: 0, deleteUser: [] as string[] };
	const state = {
		identity: { email: 'ana@example.test', firstName: 'Ana' } as ExternalIdentity,
		failFetch: false,
		failDelete: false,
		/** Subjects the vendor no longer has; 'down' makes the question fail. */
		gone: [] as string[] | 'down',
	};
	const auth: AuthProvider = {
		name: 'test',
		oauthIssuer: null,
		verifyRequest: async () => null,
		fetchIdentity: async () => {
			calls.fetchIdentity++;
			if (state.failFetch) throw new Error('vendor down');
			return state.identity;
		},
		existingSubjects: async (subjects) => {
			const { gone } = state;
			if (gone === 'down') throw new Error('vendor down');
			return new Set(subjects.filter((s) => !gone.includes(s)));
		},
		deleteUser: async (subject) => {
			calls.deleteUser.push(subject);
			if (state.failDelete) throw new Error('vendor down');
		},
		readNotice: async () => null,
	};
	return { auth, calls, state };
}

describe.skipIf(!hasDb)('account lifecycle', () => {
	const prefix = `acct${Date.now()}`;
	const db = getDb();
	let n = 0;
	let vendor: ReturnType<typeof fakeAuth>;
	let ctx: Ctx;
	const subjectOf = (id: string) => ({ provider: 'test', subject: id });

	beforeEach(() => {
		vendor = fakeAuth();
		ctx = createCtx({ auth: vendor.auth });
		// The dev database may hold other admins; pretend the user under test is the only one.
		vi.spyOn(ctx.repos.users, 'countAdmins').mockResolvedValue(1);
	});
	afterAll(async () => {
		await db.suggestion.deleteMany({ where: { community: { slug: { startsWith: prefix } } } });
		await db.community.deleteMany({ where: { slug: { startsWith: prefix } } });
		await db.user.deleteMany({ where: { authSubject: { startsWith: prefix } } });
	});

	const signUp = async () => {
		const subject = `${prefix}-${++n}`;
		await resolveCaller(ctx, subjectOf(subject)); // creates the account from the vendor identity
		return db.user.findUniqueOrThrow({
			where: { authProvider_authSubject: { authProvider: 'test', authSubject: subject } },
		});
	};

	it('creates the account from the vendor identity, then leaves a fresh one alone', async () => {
		const user = await signUp();
		expect(user.email).toBe('ana@example.test');
		expect(vendor.calls.fetchIdentity).toBe(1);
		await resolveCaller(ctx, subjectOf(user.authSubject));
		await resolveCaller(ctx, subjectOf(user.authSubject));
		expect(vendor.calls.fetchIdentity).toBe(1); // no per-request vendor calls
	});

	it('refreshes a stale account once, from the vendor', async () => {
		const user = await signUp();
		await db.user.update({
			where: { id: user.id },
			data: { identitySyncedAt: new Date(Date.now() - 48 * 3600e3) },
		});
		vendor.state.identity = { email: 'new@example.test', firstName: 'Anna' };
		await resolveCaller(ctx, subjectOf(user.authSubject));
		await resolveCaller(ctx, subjectOf(user.authSubject));
		const after = await db.user.findUniqueOrThrow({ where: { id: user.id } });
		expect(after.email).toBe('new@example.test');
		expect(after.firstName).toBe('Ana'); // names belong to the member: Settings can change them
		expect(vendor.calls.fetchIdentity).toBe(2); // sign-up + one refresh
	});

	it('survives a vendor outage during a refresh and does not retry on every request', async () => {
		const user = await signUp();
		await db.user.update({
			where: { id: user.id },
			data: { identitySyncedAt: new Date(Date.now() - 48 * 3600e3) },
		});
		vendor.state.failFetch = true;
		const caller = await resolveCaller(ctx, subjectOf(user.authSubject));
		expect(caller.deleted).toBe(false);
		await resolveCaller(ctx, subjectOf(user.authSubject));
		expect(vendor.calls.fetchIdentity).toBe(2); // sign-up + the one failed attempt
		expect((await db.user.findUniqueOrThrow({ where: { id: user.id } })).email).toBe(
			'ana@example.test',
		);
	});

	it('deletes an account: scrubs it, removes personal rows, withdraws pending suggestions, asks the vendor', async () => {
		const user = await signUp();
		const community = await db.community.create({
			data: { slug: `${prefix}-c${n}`, name: 'Acct', lat: 0, lng: 0 },
		});
		await db.notification.create({ data: { userId: user.id, kind: 'test', payload: {} } });
		await db.cityRequest.create({ data: { userId: user.id, name: 'Nowhere', lat: 89, lng: 0 } });
		const pending = await db.suggestion.create({
			data: {
				communityId: community.id,
				type: 'NEW_PLACE',
				payload: placeInput('Sent'),
				submittedById: user.id,
			},
		});

		await deleteAccount(ctx, user.id);

		const row = await db.user.findUniqueOrThrow({ where: { id: user.id } });
		expect(row).toMatchObject({ email: null, firstName: '', displayName: 'Former member' });
		expect(row.deletedAt).not.toBeNull();
		expect(await db.notification.count({ where: { userId: user.id } })).toBe(0);
		expect(await db.cityRequest.count({ where: { userId: user.id } })).toBe(0);
		expect((await db.suggestion.findUniqueOrThrow({ where: { id: pending.id } })).status).toBe(
			'WITHDRAWN',
		);
		expect(vendor.calls.deleteUser).toEqual([user.authSubject]);

		// Deleted stays deleted: a token that still verifies gets "deleted", and a refresh can't restore anything.
		expect((await resolveCaller(ctx, subjectOf(user.authSubject))).deleted).toBe(true);
		expect((await db.user.findUniqueOrThrow({ where: { id: user.id } })).email).toBeNull();
	});

	it('removes the row when a former member is deleted again and nothing refers to it', async () => {
		const empty = await signUp();
		await deleteAccount(ctx, empty.id);
		expect(await db.user.count({ where: { id: empty.id } })).toBe(1); // a first delete keeps the row
		await deleteAccount(ctx, empty.id);
		expect(await db.user.count({ where: { id: empty.id } })).toBe(0);

		const community = await db.community.create({
			data: { slug: `${prefix}-p${n}`, name: 'Purge', lat: 0, lng: 0 },
		});
		const author = await signUp();
		await db.suggestion.create({
			data: {
				communityId: community.id,
				type: 'NEW_PLACE',
				payload: placeInput('Sent'),
				submittedById: author.id,
			},
		});
		await deleteAccount(ctx, author.id);
		await deleteAccount(ctx, author.id);
		expect(await db.user.count({ where: { id: author.id } })).toBe(1); // a contribution keeps it
	});

	it('deletes an account that was deleted at the vendor, once', async () => {
		const user = await signUp();
		await accountDeletedAtProvider(ctx, user.authSubject);
		await accountDeletedAtProvider(ctx, user.authSubject); // sent twice, or our own delete reported back
		await accountDeletedAtProvider(ctx, `${prefix}-nobody`);
		const row = await db.user.findUniqueOrThrow({ where: { id: user.id } }); // scrubbed, not purged
		expect(row).toMatchObject({ email: null, displayName: 'Former member' });
	});

	it('finishes deleting at the vendor on the next request when that call failed', async () => {
		const user = await signUp();
		vendor.state.failDelete = true;
		await deleteAccount(ctx, user.id); // the account is gone here even though the vendor call failed
		expect((await db.user.findUniqueOrThrow({ where: { id: user.id } })).deletedAt).not.toBeNull();

		vendor.state.failDelete = false;
		const caller = await resolveCaller(ctx, subjectOf(user.authSubject));
		expect(caller.deleted).toBe(true);
		expect(vendor.calls.deleteUser).toEqual([user.authSubject, user.authSubject]);
	});

	describe('a new subject with the email of an existing account', () => {
		/** A moderator whose email is theirs alone. */
		const moderator = async () => {
			vendor.state.identity = { email: `${prefix}x${n}@example.test`, emailVerified: true };
			const user = await signUp();
			return db.user.update({ where: { id: user.id }, data: { role: 'MODERATOR' } });
		};
		const newSubject = () => subjectOf(`${prefix}-${++n}`);

		it('gets that account back when the old login is gone, also for requests at the same time', async () => {
			const user = await moderator();
			vendor.state.gone = [user.authSubject];
			vendor.state.identity.email = user.email?.toUpperCase();
			const to = newSubject();
			const callers = await Promise.all([1, 2, 3].map(() => resolveCaller(ctx, to)));
			for (const caller of callers)
				expect(caller).toEqual({ deleted: false, userId: user.id, role: 'MODERATOR' });
			expect(await db.user.count({ where: { authSubject: to.subject } })).toBe(1);
		});

		it('gets it back from another provider without asking the new one about the old login', async () => {
			const user = await moderator();
			await db.user.update({ where: { id: user.id }, data: { authProvider: 'other' } });
			vendor.state.gone = 'down';
			expect(await resolveCaller(ctx, newSubject())).toMatchObject({ userId: user.id });
		});

		it.each<[string, (user: { email: string | null; authSubject: string }) => unknown]>([
			['the old login still works', () => (vendor.state.gone = [])],
			['the email is not verified', () => (vendor.state.identity.emailVerified = false)],
			[
				'the email matches only as a database wildcard',
				(u) => (vendor.state.identity.email = u.email?.replace('x', '_')),
			],
			[
				'two accounts have the email',
				(u) =>
					db.user.create({
						data: {
							authProvider: 'test',
							authSubject: `${prefix}-${++n}`,
							email: u.email,
							displayName: 'Twin',
						},
					}),
			],
		])('starts a new account when %s', async (_, arrange) => {
			const user = await moderator();
			vendor.state.gone = [user.authSubject];
			await arrange(user);
			const caller = await resolveCaller(ctx, newSubject());
			expect(caller).toMatchObject({ role: 'MEMBER' });
			expect(caller).not.toMatchObject({ userId: user.id });
		});

		it('creates nothing when the vendor cannot say whether the old login is gone', async () => {
			await moderator();
			vendor.state.gone = 'down';
			const to = newSubject();
			await expect(resolveCaller(ctx, to)).rejects.toThrow('vendor down');
			expect(await db.user.count({ where: { authSubject: to.subject } })).toBe(0);
		});
	});

	it('refuses to delete or demote the last admin, until there is another', async () => {
		const user = await signUp();
		await db.user.update({ where: { id: user.id }, data: { role: 'ADMIN' } });
		await expect(deleteAccount(ctx, user.id)).rejects.toThrow(/last admin/);
		await expect(setUserRole(ctx, user.id, 'MEMBER')).rejects.toThrow(/last admin/);
		expect(await db.user.findUniqueOrThrow({ where: { id: user.id } })).toMatchObject({
			deletedAt: null,
			role: 'ADMIN',
		});
		vi.spyOn(ctx.repos.users, 'countAdmins').mockResolvedValue(2);
		expect((await setUserRole(ctx, user.id, 'MEMBER')).role).toBe('MEMBER');
	});
});
