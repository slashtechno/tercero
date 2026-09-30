import type { ImageStatus } from '@tercero/shared';
import type { Db } from '../client.ts';
import { cursorArgs, toPage } from './pagination.ts';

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
				...cursorArgs(q.cursor, q.limit),
			});
			return toPage(rows, q.limit);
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
