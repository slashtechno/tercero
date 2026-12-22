import type { Db } from '../client.ts';

export function taxonomyRepo(db: Db) {
	return {
		listCategories() {
			return db.category.findMany({
				orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
				include: { _count: { select: { places: true } } },
			});
		},
		/** Only categories that have a published place in the community, each with its place count. */
		async listCategoriesInCommunity(communityId: string) {
			const counts = await db.place.groupBy({
				by: ['categoryId'],
				where: { communityId, status: 'PUBLISHED' },
				_count: { _all: true },
			});
			const categories = await db.category.findMany({
				where: { id: { in: counts.map((c) => c.categoryId) } },
				orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
			});
			const byId = new Map(counts.map((c) => [c.categoryId, c._count._all]));
			return categories.map((c) => ({ ...c, count: byId.get(c.id) ?? 0 }));
		},
		findCategoryBySlug(slug: string) {
			return db.category.findUnique({ where: { slug } });
		},
		upsertCategory(data: { slug: string; name: string; icon: string; sortOrder?: number }) {
			return db.category.upsert({ where: { slug: data.slug }, create: data, update: data });
		},
		countCategoryUse(id: string) {
			return db.place.count({ where: { categoryId: id } });
		},
		deleteCategory(id: string) {
			return db.category.delete({ where: { id } });
		},
		listTags() {
			return db.tag.findMany({
				orderBy: { name: 'asc' },
				include: { _count: { select: { places: true } } },
			});
		},
		findTagsBySlugs(slugs: string[]) {
			return db.tag.findMany({ where: { slug: { in: slugs } } });
		},
		upsertTag(data: { slug: string; name: string }) {
			return db.tag.upsert({
				where: { slug: data.slug },
				create: data,
				update: { name: data.name },
			});
		},
		countTagUse(id: string) {
			return db.placeTag.count({ where: { tagId: id } });
		},
		deleteTag(id: string) {
			return db.tag.delete({ where: { id } });
		},
	};
}
