import type { AuthProvider, ExternalIdentity } from '@tercero/auth';
import { getDb } from '@tercero/db';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { type Ctx, createCtx } from '../context.ts';
import { hasDb } from '../test-db.ts';
import { deleteAccount, resolveCaller } from './service.ts';

/** An auth vendor that records what we ask of it and can be told to fail. */
function fakeAuth() {
	const calls = { fetchIdentity: 0, deleteUser: [] as string[] };
	const state = {
		identity: { email: 'ana@example.test', firstName: 'Ana' } as ExternalIdentity,
		failFetch: false,
		failDelete: false,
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
		existingSubjects: async (subjects) => new Set(subjects),
		deleteUser: async (subject) => {
			calls.deleteUser.push(subject);
			if (state.failDelete) throw new Error('vendor down');
		},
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
		await db.communityFollow.create({ data: { userId: user.id, communityId: community.id } });
		await db.notification.create({ data: { userId: user.id, kind: 'test', payload: {} } });
		const pending = await db.suggestion.create({
			data: { communityId: community.id, type: 'NEW_PLACE', payload: {}, submittedById: user.id },
		});

		await deleteAccount(ctx, user.id);

		const row = await db.user.findUniqueOrThrow({ where: { id: user.id } });
		expect(row).toMatchObject({ email: null, firstName: '', displayName: 'Former member' });
		expect(row.deletedAt).not.toBeNull();
		expect(await db.communityFollow.count({ where: { userId: user.id } })).toBe(0);
		expect(await db.notification.count({ where: { userId: user.id } })).toBe(0);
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
			data: { communityId: community.id, type: 'NEW_PLACE', payload: {}, submittedById: author.id },
		});
		await deleteAccount(ctx, author.id);
		await deleteAccount(ctx, author.id);
		expect(await db.user.count({ where: { id: author.id } })).toBe(1); // a contribution keeps it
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

	it('refuses to delete the last admin', async () => {
		const user = await signUp();
		await db.user.update({ where: { id: user.id }, data: { role: 'ADMIN' } });
		await expect(deleteAccount(ctx, user.id)).rejects.toThrow(/last admin/);
		expect((await db.user.findUniqueOrThrow({ where: { id: user.id } })).deletedAt).toBeNull();
	});
});
