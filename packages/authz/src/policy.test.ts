import { describe, expect, it } from 'vitest';
import { actionWho, can } from './policy.ts';
import type { Principal } from './principal.ts';

const C = 'community-1';
const member: Principal = {
	userId: 'u1',
	globalRole: 'MEMBER',
	memberships: [{ communityId: C, role: 'MEMBER' }],
};
const mod: Principal = {
	userId: 'u2',
	globalRole: 'MEMBER',
	memberships: [{ communityId: C, role: 'MODERATOR' }],
};
const cAdmin: Principal = {
	userId: 'u3',
	globalRole: 'MEMBER',
	memberships: [{ communityId: C, role: 'ADMIN' }],
};
const gAdmin: Principal = { userId: 'u4', globalRole: 'ADMIN', memberships: [] };
const outsider: Principal = { userId: 'u5', globalRole: 'MEMBER', memberships: [] };

describe('can()', () => {
	it('denies anonymous everything', () => {
		expect(can(null, 'suggestion:create')).toBe(false);
	});
	it('lets any signed-in user create suggestions and upload images', () => {
		expect(can(outsider, 'suggestion:create', { communityId: C })).toBe(true);
		expect(can(outsider, 'image:upload', { communityId: C })).toBe(true);
	});
	it('scopes moderation to the community', () => {
		expect(can(mod, 'suggestion:review', { communityId: C })).toBe(true);
		expect(can(mod, 'suggestion:review', { communityId: 'other' })).toBe(false);
		expect(can(member, 'suggestion:review', { communityId: C })).toBe(false);
	});
	it('reserves membership management for community admins', () => {
		expect(can(mod, 'community:members', { communityId: C })).toBe(false);
		expect(can(cAdmin, 'community:members', { communityId: C })).toBe(true);
	});
	it('reserves destructive and global actions for global admins', () => {
		for (const a of [
			'place:delete',
			'community:delete',
			'taxonomy:manage',
			'user:manage-roles',
		] as const) {
			expect(can(cAdmin, a, { communityId: C })).toBe(false);
			expect(can(gAdmin, a, { communityId: C })).toBe(true);
		}
	});
	it('lets owners withdraw only while pending', () => {
		expect(can(member, 'suggestion:withdraw', { ownerId: 'u1', isPending: true })).toBe(true);
		expect(can(member, 'suggestion:withdraw', { ownerId: 'u1', isPending: false })).toBe(false);
		expect(can(member, 'suggestion:withdraw', { ownerId: 'u9', isPending: true })).toBe(false);
	});
});

describe('actionWho', () => {
	it('documents every action', () => {
		for (const a of ['place:edit', 'image:delete', 'community:members'] as const)
			expect(actionWho[a]).toBeTruthy();
	});
});
