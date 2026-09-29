import type { GlobalRole } from '@tercero/shared';
import type { Db } from '../client.ts';

export type ExternalIdentity = {
	provider: string;
	subject: string;
	email?: string;
	displayName?: string;
	avatarUrl?: string;
};

export function usersRepo(db: Db) {
	return {
		findByIdentity(provider: string, subject: string) {
			return db.user.findUnique({
				where: { authProvider_authSubject: { authProvider: provider, authSubject: subject } },
				include: { memberships: { select: { communityId: true, role: true } } },
			});
		},
		/** Called on first sight of a token subject. `hydrate` fetches profile details lazily. */
		async findOrCreateByIdentity(
			identity: { provider: string; subject: string },
			hydrate: () => Promise<Omit<ExternalIdentity, 'provider' | 'subject'>>,
		) {
			const existing = await this.findByIdentity(identity.provider, identity.subject);
			if (existing) return existing;
			const details = await hydrate();
			return db.user.create({
				data: {
					authProvider: identity.provider,
					authSubject: identity.subject,
					email: details.email,
					displayName: details.displayName ?? 'Member',
					avatarUrl: details.avatarUrl,
				},
				include: { memberships: { select: { communityId: true, role: true } } },
			});
		},
		findById(id: string) {
			return db.user.findUnique({ where: { id }, include: { memberships: true } });
		},
		updateProfile(id: string, data: { displayName?: string }) {
			return db.user.update({ where: { id }, data });
		},
		setGlobalRole(id: string, globalRole: GlobalRole) {
			return db.user.update({ where: { id }, data: { globalRole } });
		},
		softDeleteByIdentity(provider: string, subject: string) {
			return db.user.updateMany({
				where: { authProvider: provider, authSubject: subject },
				data: { deletedAt: new Date(), email: null, avatarUrl: null, displayName: 'Former member' },
			});
		},
		bumpTrust(id: string, delta: number) {
			return db.user.update({ where: { id }, data: { trustScore: { increment: delta } } });
		},
		list(args: { q?: string; limit: number }) {
			return db.user.findMany({
				where: args.q
					? {
							OR: [
								{ displayName: { contains: args.q, mode: 'insensitive' } },
								{ email: { contains: args.q, mode: 'insensitive' } },
							],
						}
					: undefined,
				take: args.limit,
				orderBy: { createdAt: 'desc' },
				include: { memberships: true },
			});
		},
	};
}
