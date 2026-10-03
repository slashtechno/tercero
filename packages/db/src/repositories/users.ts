import { defaultPublicName, type Role } from '@tercero/shared';
import type { Db } from '../client.ts';
import { Prisma } from '../generated/client.ts';
import { dateKey, keyset, toPage } from './pagination.ts';

/** Profile details from the auth provider (structurally @tercero/auth's ExternalIdentity). */
type Identity = {
	email?: string;
	firstName?: string;
	lastName?: string;
	username?: string;
	avatarUrl?: string;
};

export function usersRepo(db: Db) {
	return {
		findByIdentity(provider: string, subject: string) {
			return db.user.findUnique({
				where: { authProvider_authSubject: { authProvider: provider, authSubject: subject } },
			});
		},
		/**
		 * Called on first sight of a token subject. `hydrate` fetches profile details lazily. Concurrent first
		 * requests race to create the row; the loser (unique violation) reads the winner's row instead.
		 */
		async findOrCreateByIdentity(
			identity: { provider: string; subject: string },
			hydrate: () => Promise<Identity>,
		) {
			const existing = await this.findByIdentity(identity.provider, identity.subject);
			if (existing) return existing;
			const details = await hydrate();
			try {
				return await db.user.create({
					data: {
						authProvider: identity.provider,
						authSubject: identity.subject,
						email: details.email,
						firstName: details.firstName ?? '',
						lastName: details.lastName ?? '',
						displayName: defaultPublicName(details),
						avatarUrl: details.avatarUrl,
					},
				});
			} catch (err) {
				if (!(err instanceof Prisma.PrismaClientKnownRequestError) || err.code !== 'P2002')
					throw err;
				const winner = await this.findByIdentity(identity.provider, identity.subject);
				if (!winner) throw err;
				return winner;
			}
		},
		findById(id: string) {
			return db.user.findUnique({
				where: { id },
				include: { follows: { select: { communityId: true } } },
			});
		},
		updateProfile(
			id: string,
			data: {
				email?: string;
				firstName?: string;
				lastName?: string;
				displayName?: string;
				publicCredit?: boolean;
				emailNotifications?: boolean;
			},
		) {
			return db.user.update({ where: { id }, data });
		},
		countAdmins() {
			return db.user.count({ where: { role: 'ADMIN', deletedAt: null } });
		},
		setRole(id: string, role: Role) {
			return db.user.update({ where: { id }, data: { role } });
		},
		/** Webhook sync. Skips deleted accounts, so a delayed update can never restore what a deletion cleared. */
		syncFromProvider(
			provider: string,
			subject: string,
			data: { email?: string; firstName?: string; lastName?: string },
		) {
			return db.user.updateMany({
				where: { authProvider: provider, authSubject: subject, deletedAt: null },
				data,
			});
		},
		softDeleteByIdentity(provider: string, subject: string) {
			return db.user.updateMany({
				where: { authProvider: provider, authSubject: subject },
				data: {
					deletedAt: new Date(),
					email: null,
					avatarUrl: null,
					firstName: '',
					lastName: '',
					displayName: 'Former member',
				},
			});
		},
		bumpTrust(id: string, delta: number) {
			return db.user.update({ where: { id }, data: { trustScore: { increment: delta } } });
		},
		async list(args: { q?: string; cursor?: string; limit: number }) {
			const rows = await db.user.findMany({
				where: {
					...(args.q && {
						OR: [
							{ displayName: { contains: args.q, mode: 'insensitive' } },
							{ email: { contains: args.q, mode: 'insensitive' } },
						],
					}),
					AND: keyset<Prisma.UserWhereInput>(args.cursor, {
						field: 'createdAt',
						dir: 'desc',
						date: true,
					}),
				},
				orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
				include: { _count: { select: { follows: true } } },
				take: args.limit + 1,
			});
			return toPage(rows, args.limit, (u) => dateKey(u.createdAt));
		},
	};
}
