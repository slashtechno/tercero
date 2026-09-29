import type { Role } from '@tercero/shared';
import type { Ctx } from '../context.ts';
import { DomainError } from '../errors.ts';

/** Admin-only role change. Refuses to remove the last admin, which would lock everyone out of /admin. */
export async function setUserRole(ctx: Ctx, userId: string, role: Role) {
	const user = await ctx.repos.users.findById(userId);
	if (!user) throw new DomainError('NOT_FOUND', 'User not found');
	if (user.role === 'ADMIN' && role !== 'ADMIN' && (await ctx.repos.users.countAdmins()) <= 1)
		throw new DomainError('CONFLICT', "Can't remove the last admin; make someone else admin first");
	return ctx.repos.users.setRole(userId, role);
}
