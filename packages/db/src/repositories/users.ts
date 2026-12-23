import { defaultDisplayName, type Role } from '@tercero/shared';
import type { Db } from '../client.ts';
import { Prisma } from '../generated/client.ts';
import { createdAtWindow, toDatePage } from './pagination.ts';

/** Profile details from the auth provider (structurally @tercero/auth's ExternalIdentity). */
type Identity = {
	email?: string;
	firstName?: string;
	lastName?: string;
	username?: string;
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
		/** Live accounts with this email, ignoring case. */
		async listLiveByEmail(email: string) {
			const rows = await db.user.findMany({
				where: { email: { equals: email, mode: 'insensitive' }, deletedAt: null },
			});
			// The database reads `_` and `%` in the address as wildcards, so compare again here.
			return rows.filter((u) => u.email?.toLowerCase() === email.toLowerCase());
		},
		/** Points an account at a new sign-in. Does nothing if another request already moved or deleted it. */
		async moveToIdentity(
			user: { id: string; authProvider: string; authSubject: string },
			to: { provider: string; subject: string },
		) {
			await db.user.updateMany({
				where: {
					id: user.id,
					authProvider: user.authProvider,
					authSubject: user.authSubject,
					deletedAt: null,
				},
				data: { authProvider: to.provider, authSubject: to.subject, identitySyncedAt: new Date() },
			});
			return this.findByIdentity(to.provider, to.subject);
		},
		/**
		 * Creates the account for a new sign-in. Concurrent first requests race to create the row; the loser
		 * (unique violation) reads the winner's row instead.
		 */
		async createFromIdentity(to: { provider: string; subject: string }, details: Identity) {
			try {
				return await db.user.create({
					data: {
						authProvider: to.provider,
						authSubject: to.subject,
						email: details.email,
						firstName: details.firstName ?? '',
						lastName: details.lastName ?? '',
						displayName: defaultDisplayName(details),
						identitySyncedAt: new Date(),
					},
				});
			} catch (err) {
				if (!(err instanceof Prisma.PrismaClientKnownRequestError) || err.code !== 'P2002')
					throw err;
				const winner = await this.findByIdentity(to.provider, to.subject);
				if (!winner) throw err;
				return winner;
			}
		},
		findById(id: string) {
			return db.user.findUnique({ where: { id } });
		},
		updateProfile(
			id: string,
			data: {
				email?: string;
				firstName?: string;
				lastName?: string;
				displayName?: string;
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
		 * Copies the vendor's email onto a live account and stamps the sync time (also with no email, to record a
		 * failed attempt). The names stay as the person set them. Deleted accounts are never touched, so nothing can restore what deletion cleared.
		 */
		syncFromProvider(provider: string, subject: string, email?: string) {
			return db.user.updateMany({
				where: { authProvider: provider, authSubject: subject, deletedAt: null },
				data: { email, identitySyncedAt: new Date() },
			});
		},
		/**
		 * Account deletion. The row stays (content and history reference it) but loses everything personal, and the
		 * personal rows go. Submitted content stays under "Former member"; suggestions still waiting are withdrawn.
		 */
		deleteAccount(id: string) {
			return db.$transaction([
				db.favorite.deleteMany({ where: { userId: id } }),
				db.notification.deleteMany({ where: { userId: id } }),
				db.checkIn.deleteMany({ where: { userId: id } }),
				db.cityRequest.deleteMany({ where: { userId: id } }),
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
