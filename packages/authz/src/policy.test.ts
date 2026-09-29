import { describe, expect, it } from 'vitest';
import { canRemovePending, hasRole, type Principal } from './policy.ts';

const as = (role: Principal['role'], userId = 'u1'): Principal => ({ userId, role });

describe('policy', () => {
	it('ranks roles', () => {
		expect(hasRole(as('MODERATOR'), 'MODERATOR')).toBe(true);
		expect(hasRole(as('ADMIN'), 'MODERATOR')).toBe(true);
		expect(hasRole(as('MODERATOR'), 'ADMIN')).toBe(false);
		expect(hasRole(null, 'MEMBER')).toBe(false);
	});
	it('lets owners remove only pending items', () => {
		expect(canRemovePending(as('MEMBER'), { ownerId: 'u1', isPending: true })).toBe(true);
		expect(canRemovePending(as('MEMBER'), { ownerId: 'u1', isPending: false })).toBe(false);
		expect(canRemovePending(as('MEMBER'), { ownerId: 'u2', isPending: true })).toBe(false);
		expect(canRemovePending(as('MODERATOR'), { ownerId: 'u2', isPending: false })).toBe(true);
	});
});
