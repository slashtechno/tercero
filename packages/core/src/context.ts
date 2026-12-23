import { type AuthProvider, createAuthProvider } from '@tercero/auth';
import {
	checkInsRepo,
	cityRequestsRepo,
	communitiesRepo,
	type Db,
	favoritesRepo,
	getDb,
	imagesRepo,
	notificationsRepo,
	placeEventsRepo,
	placesRepo,
	suggestionsRepo,
	usersRepo,
} from '@tercero/db';
import { createEmailProvider, type EmailProvider } from '@tercero/notify';
import { createStorageProvider, type StorageProvider } from '@tercero/storage';

/** Everything a service needs. Built once per process; tests can pass fakes. */
export type Ctx = {
	db: Db;
	storage: StorageProvider;
	email: EmailProvider;
	auth: AuthProvider;
	repos: ReturnType<typeof buildRepos>;
};

/** The repositories for one database handle: the shared client, or one open transaction. */
function buildRepos(db: Db) {
	return {
		users: usersRepo(db),
		communities: communitiesRepo(db),
		cityRequests: cityRequestsRepo(db),
		places: placesRepo(db),
		placeEvents: placeEventsRepo(db),
		checkIns: checkInsRepo(db),
		images: imagesRepo(db),
		favorites: favoritesRepo(db),
		suggestions: suggestionsRepo(db),
		notifications: notificationsRepo(db),
	};
}

/** The same context with every repository running inside `tx`. */
export function scopedCtx(ctx: Ctx, tx: Parameters<Parameters<Db['$transaction']>[0]>[0]): Ctx {
	const db = tx as Db;
	return { ...ctx, db, repos: buildRepos(db) };
}

export function createCtx(
	overrides: Partial<Pick<Ctx, 'db' | 'storage' | 'email' | 'auth'>> = {},
): Ctx {
	const db = overrides.db ?? getDb();
	return {
		db,
		storage: overrides.storage ?? createStorageProvider(),
		email: overrides.email ?? createEmailProvider(),
		auth: overrides.auth ?? createAuthProvider(),
		repos: buildRepos(db),
	};
}
