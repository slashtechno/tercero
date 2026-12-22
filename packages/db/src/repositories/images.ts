import type { ImageStatus } from '@tercero/shared';
import type { Db } from '../client.ts';
import type { Prisma } from '../generated/client.ts';
import { createdAtWindow, toDatePage } from './pagination.ts';

export function imagesRepo(db: Db) {
	return {
		create(data: {
			placeId: string;
			storageKey: string;
			width: number;
			height: number;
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
				...createdAtWindow<Prisma.PlaceImageWhereInput>(q, 'desc', {}),
				select: {
					id: true,
					status: true,
					storageKey: true,
					createdAt: true,
					place: { select: { name: true, slug: true, community: { select: { slug: true } } } },
				},
			});
			return toDatePage(rows, q.limit);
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
			return db.placeImage.count({ where: { placeId } });
		},
		countPendingByUploader(userId: string) {
			return db.placeImage.count({ where: { uploadedById: userId, status: 'PENDING' } });
		},
		countWaiting() {
			return db.placeImage.count({ where: { status: 'PENDING' } });
		},
		/** Oldest first; `communityId` narrows it (a filter, not a permission). */
		async listPending(q: { communityId?: string; cursor?: string; limit: number }) {
			const rows = await db.placeImage.findMany({
				...createdAtWindow<Prisma.PlaceImageWhereInput>(q, 'asc', {
					status: 'PENDING',
					...(q.communityId && { place: { communityId: q.communityId } }),
				}),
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
			});
			return toDatePage(rows, q.limit);
		},
		/** Every photo one person uploaded, in any status, newest first (admin user page). */
		async listForUploader(userId: string, q: { cursor?: string; limit: number }) {
			const rows = await db.placeImage.findMany({
				...createdAtWindow<Prisma.PlaceImageWhereInput>(q, 'desc', { uploadedById: userId }),
				include: { place: { select: { id: true, name: true } } },
			});
			return toDatePage(rows, q.limit);
		},
		/** Puts the photo after the others of its place, so approving one never changes the cover. */
		async approve(id: string, placeId: string) {
			const { _max } = await db.placeImage.aggregate({
				where: { placeId, status: 'APPROVED' },
				_max: { sortOrder: true },
			});
			return db.placeImage.update({
				where: { id },
				data: { status: 'APPROVED', sortOrder: (_max.sortOrder ?? -1) + 1 },
			});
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
