import { describe, expect, it } from 'vitest';
import type { Ctx } from '../context.ts';
import { setUserRole } from './service.ts';

// Pure logic: a fake ctx with just the repo methods the service touches.
const ctxWith = (role: string, admins: number) =>
	({
		repos: {
			users: {
				findById: async () => ({ id: 'u1', role }),
				countAdmins: async () => admins,
				setRole: async (_id: string, r: string) => ({ id: 'u1', role: r }),
			},
		},
	}) as unknown as Ctx;

describe('setUserRole', () => {
	it('refuses to demote the last admin', async () => {
		await expect(setUserRole(ctxWith('ADMIN', 1), 'u1', 'MODERATOR')).rejects.toThrow(/last admin/);
	});
	it('allows it when another admin exists', async () => {
		expect((await setUserRole(ctxWith('ADMIN', 2), 'u1', 'MEMBER')).role).toBe('MEMBER');
	});
});
