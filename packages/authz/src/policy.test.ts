import { describe, expect, it } from 'vitest';
import { hasRole, type Principal } from './policy.ts';

const as = (role: Principal['role'], userId = 'u1'): Principal => ({ userId, role });

describe('policy', () => {
	it('ranks roles', () => {
		expect(hasRole(as('MODERATOR'), 'MODERATOR')).toBe(true);
		expect(hasRole(as('ADMIN'), 'MODERATOR')).toBe(true);
		expect(hasRole(as('MODERATOR'), 'ADMIN')).toBe(false);
		expect(hasRole(null, 'MEMBER')).toBe(false);
	});
});
