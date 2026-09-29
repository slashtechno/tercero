import {
	communitiesRepo,
	type Db,
	favoritesRepo,
	getDb,
	imagesRepo,
	placesRepo,
	suggestionsRepo,
	taxonomyRepo,
	usersRepo,
} from '@tercero/db';
import { createStorageProvider, type StorageProvider } from '@tercero/storage';

/** Everything a service needs. Built once per process; tests can pass fakes. */
export type Ctx = {
	db: Db;
	storage: StorageProvider;
	repos: ReturnType<typeof buildRepos>;
};

function buildRepos(db: Db) {
	return {
		users: usersRepo(db),
		communities: communitiesRepo(db),
		taxonomy: taxonomyRepo(db),
		places: placesRepo(db),
		images: imagesRepo(db),
		favorites: favoritesRepo(db),
		suggestions: suggestionsRepo(db),
	};
}

export function createCtx(overrides: Partial<Pick<Ctx, 'db' | 'storage'>> = {}): Ctx {
	const db = overrides.db ?? getDb();
	return { db, storage: overrides.storage ?? createStorageProvider(), repos: buildRepos(db) };
}
