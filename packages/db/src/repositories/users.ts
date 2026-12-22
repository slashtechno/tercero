import { defaultPublicName, type Role } from '@tercero/shared';
import type { Db } from '../client.ts';
import { Prisma } from '../generated/client.ts';
import { createdAtWindow, toDatePage } from './pagination.ts';

/** Profile details from the auth provider (structurally @tercero/auth's ExternalIdentity). */
type Identity = {
	email?: string;
	firstName?: string;
	lastName?: string;
	username?: string;
	avatarUrl?: string;
};

/**
 * What each of these people did: how their suggestions were decided, and the last time they contributed anything. Counted
 * from the contributions themselves, in one query per kind for the whole page.
 */
async function activityOf(db: Db, ids: string[]) {
	const last = { _max: { createdAt: true } } as const;
	const [suggestions, photos, checkIns, changes] = await Promise.all([
		db.suggestion.groupBy({
			by: ['submittedById', 'status'],
			where: { submittedById: { in: ids } },
			_count: true,
			...last,
		}),
		db.placeImage.groupBy({ by: ['uploadedById'], where: { uploadedById: { in: ids } }, ...last }),
		db.checkIn.groupBy({ by: ['userId'], where: { userId: { in: ids } }, ...last }),
		db.placeEvent.groupBy({ by: ['actorId'], where: { actorId: { in: ids } }, ...last }),
	]);
	return (id: string) => {
		const sent = suggestions.filter((s) => s.submittedById === id);
		const count = (status: string) => sent.find((s) => s.status === status)?._count ?? 0;
		const times = [
			...sent,
			...photos.filter((p) => p.uploadedById === id),
			...checkIns.filter((c) => c.userId === id),
			...changes.filter((c) => c.actorId === id),
		].map((row) => row._max.createdAt?.getTime() ?? 0);
		return {
			record: { approved: count('APPROVED'), rejected: count('REJECTED') },
			waiting: count('PENDING'),
			lastContributedAt: times.length ? new Date(Math.max(...times)) : null,
		};
	};
}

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
						identitySyncedAt: new Date(),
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
		/** One page of live accounts of one auth provider, newest first, for checking them against the vendor. */
		async listLive(provider: string, q: { cursor?: string; limit: number }) {
			const rows = await db.user.findMany({
				...createdAtWindow<Prisma.UserWhereInput>(q, 'desc', {
					authProvider: provider,
					deletedAt: null,
				}),
				select: {
					id: true,
					authSubject: true,
					displayName: true,
					firstName: true,
					lastName: true,
					email: true,
					role: true,
					createdAt: true,
				},
			});
			return toDatePage(rows, q.limit);
		},
		/**
		 * Copies the vendor's email and names onto a live account and stamps the sync time (also with no data, to
		 * record a failed attempt). Deleted accounts are never touched, so nothing can restore what deletion cleared.
		 */
		syncFromProvider(
			provider: string,
			subject: string,
			data: { email?: string; firstName?: string; lastName?: string } = {},
		) {
			return db.user.updateMany({
				where: { authProvider: provider, authSubject: subject, deletedAt: null },
				data: { ...data, identitySyncedAt: new Date() },
			});
		},
		/**
		 * Account deletion. The row stays (content and history reference it) but loses everything personal, and the
		 * personal rows go. Submitted content stays under "Former member"; suggestions still waiting are withdrawn.
		 */
		deleteAccount(id: string) {
			return db.$transaction([
				db.favorite.deleteMany({ where: { userId: id } }),
				db.communityFollow.deleteMany({ where: { userId: id } }),
				db.notification.deleteMany({ where: { userId: id } }),
				db.checkIn.deleteMany({ where: { userId: id } }),
				db.suggestion.updateMany({
					where: { submittedById: id, status: 'PENDING' },
					data: { status: 'WITHDRAWN' },
				}),
				db.user.update({
					where: { id },
					data: {
						deletedAt: new Date(),
						role: 'MEMBER',
						email: null,
						avatarUrl: null,
						firstName: '',
						lastName: '',
						displayName: 'Former member',
					},
				}),
			]);
		},
		/** The row with a count of everything that points at it; the admin detail view and `purge` rules use it. */
		findWithActivity(id: string) {
			return db.user.findUnique({
				where: { id },
				include: {
					_count: {
						select: {
							follows: true,
							favorites: true,
							checkIns: true,
							suggestions: true,
							reviewedSuggestions: true,
							images: true,
							createdPlaces: true,
							placeEvents: true,
						},
					},
				},
			});
		},
		/** Removes the row itself. Only for an account nothing refers to any more (core checks that). */
		purge(id: string) {
			return db.user.delete({ where: { id } });
		},
		async list(args: { q?: string; role?: Role; cursor?: string; limit: number }) {
			const rows = await db.user.findMany({
				...createdAtWindow<Prisma.UserWhereInput>(args, 'desc', {
					...(args.role && { role: args.role }),
					...(args.q && {
						OR: [
							{ displayName: { contains: args.q, mode: 'insensitive' } },
							{ email: { contains: args.q, mode: 'insensitive' } },
							{ firstName: { contains: args.q, mode: 'insensitive' } },
							{ lastName: { contains: args.q, mode: 'insensitive' } },
						],
					}),
				}),
			});
			const page = toDatePage(rows, args.limit);
			const activity = await activityOf(
				db,
				page.items.map((u) => u.id),
			);
			return { ...page, items: page.items.map((u) => ({ ...u, ...activity(u.id) })) };
		},
	};
}
