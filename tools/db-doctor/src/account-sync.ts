import type { AuthProvider, ExternalIdentity } from '@tercero/auth';
import { type Db, usersRepo } from '@tercero/db';
import type { Check } from './checks.ts';

type Fix = { id: string; subject: string; gone: boolean; changes: Record<string, string> };

/**
 * Catches up with the auth vendor after missed webhooks (server down, retries exhausted): accounts deleted there
 * are soft-deleted here, and changed email / names are copied over. Asks the vendor about every live account.
 */
export function accountSyncCheck(auth: AuthProvider | null): Check {
	let pending: Fix[] = [];
	return {
		name: 'accounts out of sync with the auth provider (missed webhooks)',
		run: async (db: Db) => {
			pending = [];
			if (!auth)
				return { count: 0, detail: 'skipped: auth provider not configured in this environment' };
			const users = await db.user.findMany({
				where: { authProvider: auth.name, deletedAt: null },
				select: { id: true, authSubject: true, email: true, firstName: true, lastName: true },
			});
			let vendor: Map<string, ExternalIdentity>;
			try {
				vendor = await auth.findIdentities(users.map((u) => u.authSubject));
			} catch (err) {
				// Never guess from a failed lookup: nothing is deleted or changed.
				const reason = err instanceof Error ? err.message : String(err);
				return {
					count: 1,
					detail: `could not ask the auth provider, nothing was checked: ${reason}`,
				};
			}
			for (const u of users) {
				const theirs = vendor.get(u.authSubject);
				if (!theirs) {
					pending.push({ id: u.id, subject: u.authSubject, gone: true, changes: {} });
					continue;
				}
				const changes: Record<string, string> = {};
				if (theirs.email !== undefined && theirs.email !== u.email) changes.email = theirs.email;
				if (theirs.firstName !== undefined && theirs.firstName !== u.firstName)
					changes.firstName = theirs.firstName;
				if (theirs.lastName !== undefined && theirs.lastName !== u.lastName)
					changes.lastName = theirs.lastName;
				if (Object.keys(changes).length)
					pending.push({ id: u.id, subject: u.authSubject, gone: false, changes });
			}
			const gone = pending.filter((p) => p.gone).length;
			return {
				count: pending.length,
				detail: `${gone} deleted at the provider, ${pending.length - gone} changed`,
			};
		},
		fix: async (db: Db) => {
			const users = usersRepo(db);
			for (const p of pending) {
				if (p.gone) await users.softDeleteByIdentity(auth?.name ?? '', p.subject);
				else await users.syncFromProvider(auth?.name ?? '', p.subject, p.changes);
			}
		},
	};
}
