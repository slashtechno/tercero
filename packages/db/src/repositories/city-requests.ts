import type { CityRequestInput } from '@tercero/shared';
import type { Db } from '../client.ts';

export function cityRequestsRepo(db: Db) {
	return {
		/** Asking twice for the same city counts once. */
		async add(userId: string, { name, lat, lng }: CityRequestInput) {
			await db.cityRequest.createMany({ data: { userId, name, lat, lng }, skipDuplicates: true });
		},
		list() {
			return db.cityRequest.findMany();
		},
		/** The 50 most wanted cities. The name comes from members, so another name for the same point is another row. */
		async byCity() {
			const rows = await db.cityRequest.groupBy({
				by: ['name', 'lat', 'lng'],
				_count: { _all: true },
				orderBy: [{ _count: { id: 'desc' } }, { name: 'asc' }],
				take: 50,
			});
			return rows.map(({ _count, ...city }) => ({ ...city, people: _count._all }));
		},
		deleteMany(ids: string[]) {
			return db.cityRequest.deleteMany({ where: { id: { in: ids } } });
		},
		deleteCity({ name, lat, lng }: CityRequestInput) {
			return db.cityRequest.deleteMany({ where: { name, lat, lng } });
		},
	};
}
