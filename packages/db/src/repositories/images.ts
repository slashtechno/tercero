import type { ImageStatus } from '@tercero/shared';
import type { Db } from '../client.ts';
import type { Prisma } from '../generated/client.ts';
import { dateKey, keyset, toPage } from './pagination.ts';

export function imagesRepo(db: Db) {
	return {
		create(data: {
			placeId: string;
			storageKey: string;
			contentType: string;
			width: number;
			height: number;
			bytes: number;
			alt: string;
			uploadedById: string;
			status: ImageStatus;
		}) {
			return db.placeImage.create({ data });
		},
		findById(id: string) {
			return db.placeImage.findUnique({
				where: { id },
				include: { place: { select: { communityId: true } } },
			});
		},
		/** One page of every photo record, newest first, for checking that its file still exists in storage. */
		async listForFileCheck(q: { cursor?: string; limit: number }) {
			const rows = await db.placeImage.findMany({
				where: {
					AND: keyset<Prisma.PlaceImageWhereInput>(q.cursor, {
						field: 'createdAt',
						dir: 'desc',
						date: true,
					}),
				},
				select: {
					id: true,
					status: true,
					storageKey: true,
					createdAt: true,
					place: { select: { name: true, slug: true, community: { select: { slug: true } } } },
				},
				orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
				take: q.limit + 1,
			});
			return toPage(rows, q.limit, (i) => dateKey(i.createdAt));
		},
		/** The subset of `keys` that some photo record points at. */
		async keysInUse(keys: string[]) {
			const rows = await db.placeImage.findMany({
				where: { storageKey: { in: keys } },
				select: { storageKey: true },
			});
			return new Set(rows.map((r) => r.storageKey));
		},
		countForPlace(placeId: string) {
			return db.placeImage.count({ where: { placeId, status: { not: 'REJECTED' } } });
		},
		countPendingByUploader(userId: string) {
			return db.placeImage.count({ where: { uploadedById: userId, status: 'PENDING' } });
		},
		/** Oldest first; `communityId` narrows it (a filter, not a permission). */
		async listPending(q: { communityId?: string; cursor?: string; limit: number }) {
			const rows = await db.placeImage.findMany({
				where: {
					status: 'PENDING',
					...(q.communityId && { place: { communityId: q.communityId } }),
					AND: keyset<Prisma.PlaceImageWhereInput>(q.cursor, {
						field: 'createdAt',
						dir: 'asc',
						date: true,
					}),
				},
				include: {
					place: {
						select: {
							id: true,
							name: true,
							slug: true,
							community: { select: { slug: true, name: true } },
						},
					},
				},
				orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
				take: q.limit + 1,
			});
			return toPage(rows, q.limit, (i) => dateKey(i.createdAt));
		},
		setStatus(id: string, status: ImageStatus) {
			return db.placeImage.update({ where: { id }, data: { status } });
		},
		reorder(placeId: string, orderedIds: string[]) {
			return db.$transaction(
				orderedIds.map((id, sortOrder) =>
					db.placeImage.update({ where: { id, placeId }, data: { sortOrder } }),
				),
			);
		},
		keysForPlace(placeId: string) {
			return db.placeImage.findMany({ where: { placeId }, select: { storageKey: true } });
		},
		delete(id: string) {
			return db.placeImage.delete({ where: { id } });
		},
	};
}
