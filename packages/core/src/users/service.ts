import type { ExternalIdentity, VerifiedSubject } from '@tercero/auth';
import { readVar } from '@tercero/config';
import type { Role } from '@tercero/shared';
import type { Ctx } from '../context.ts';
import { DomainError } from '../errors.ts';

export async function userOr404(ctx: Ctx, id: string) {
	const user = await ctx.repos.users.findById(id);
	if (!user) throw new DomainError('NOT_FOUND', 'User not found');
	return user;
}

/** Admin-only role change. Refuses to remove the last admin, which would lock everyone out of /admin. */
export async function setUserRole(ctx: Ctx, userId: string, role: Role) {
	const user = await userOr404(ctx, userId);
	if (user.deletedAt) throw new DomainError('CONFLICT', 'This account was deleted');
	if (user.role === 'ADMIN' && role !== 'ADMIN' && (await ctx.repos.users.countAdmins()) <= 1)
		throw new DomainError('CONFLICT', "Can't remove the last admin; make someone else admin first");
	return ctx.repos.users.setRole(userId, role);
}

/** Admin-only change of someone's display name. A deleted account keeps "Former member". */
export async function renameUser(ctx: Ctx, userId: string, displayName: string) {
	const user = await userOr404(ctx, userId);
	if (user.deletedAt) throw new DomainError('CONFLICT', 'This account was deleted');
	return ctx.repos.users.updateProfile(userId, { displayName });
}

/** How long a copy of the vendor's email and names is trusted before the next request refreshes it. */
const IDENTITY_TTL_MS = 24 * 60 * 60 * 1000;
/** A slow vendor must not slow every request down: give up on a refresh after this long. */
const IDENTITY_TIMEOUT_MS = 3000;

export type Caller = { deleted: false; userId: string; role: Role } | { deleted: true };

/** True when this verified email is listed in ADMIN_EMAILS. The dev provider never sets `emailVerified`. */
export function isBootstrapAdmin(identity: { email?: string; emailVerified?: boolean }): boolean {
	if (!identity.emailVerified || !identity.email) return false;
	const list = (readVar('ADMIN_EMAILS') ?? '').split(',').map((e) => e.trim().toLowerCase());
	return list.includes(identity.email.toLowerCase());
}

/**
 * After a change of sign-in provider everyone arrives with a new subject. This finds the account the person already
 * has, by verified email, and points it at the new subject. Only when the provider no longer knows the old subject:
 * a login that still works is never replaced. Null when there is no such account. Throws when the provider cannot be
 * asked, because creating a second account instead could not be undone.
 */
async function reconnectAccount(ctx: Ctx, subject: VerifiedSubject, identity: ExternalIdentity) {
	if (!identity.emailVerified || !identity.email) return null;
	const [account, ...others] = await ctx.repos.users.listLiveByEmail(identity.email);
	if (!account || others.length > 0) return null;
	if (account.authProvider === ctx.auth.name) {
		const known = await ctx.auth.existingSubjects([account.authSubject]);
		if (known.has(account.authSubject)) return null;
	}
	return ctx.repos.users.moveToIdentity(account, subject);
}

/**
 * Who a verified token belongs to. Reconnects or creates the account on first sight, and pulls the vendor's
 * current email at most once a day (best effort: a vendor outage never fails a refresh), so nothing depends on
 * the vendor pushing changes to us. A deleted account stays deleted; if the vendor still has it (the delete call
 * failed earlier), finish removing it there now.
 */
export async function resolveCaller(ctx: Ctx, subject: VerifiedSubject): Promise<Caller> {
	const { users } = ctx.repos;
	let user = await users.findByIdentity(subject.provider, subject.subject);
	if (!user) {
		const identity = await ctx.auth.fetchIdentity(subject.subject);
		user =
			(await reconnectAccount(ctx, subject, identity)) ??
			(await users.createFromIdentity(subject, identity));
		if (isBootstrapAdmin(identity) && user.role !== 'ADMIN')
			user = await users.setRole(user.id, 'ADMIN');
	}
	if (user.deletedAt) {
		await ctx.auth.deleteUser(subject.subject).catch(() => {});
		return { deleted: true };
	}
	const age = Date.now() - (user.identitySyncedAt?.getTime() ?? 0);
	if (age > IDENTITY_TTL_MS) {
		try {
			const identity = await withTimeout(ctx.auth.fetchIdentity(subject.subject));
			if (isBootstrapAdmin(identity) && user.role !== 'ADMIN') {
				user = await users.setRole(user.id, 'ADMIN');
			}
			await users.syncFromProvider(subject.provider, subject.subject, identity.email);
		} catch {
			// Record the attempt so a vendor outage is retried tomorrow, not on every request.
			await users.syncFromProvider(subject.provider, subject.subject);
		}
	}
	return { deleted: false, userId: user.id, role: user.role };
}

function withTimeout<T>(promise: Promise<T>): Promise<T> {
	return Promise.race([
		promise,
		new Promise<never>((_, reject) =>
			setTimeout(() => reject(new Error('identity lookup timed out')), IDENTITY_TIMEOUT_MS),
		),
	]);
}

/** What an admin sees about one account: the profile, a count of everything the account touched, and how its
 * suggestions were decided. */
export async function userDetail(ctx: Ctx, userId: string) {
	const [user, record] = await Promise.all([
		ctx.repos.users.findWithActivity(userId),
		ctx.repos.suggestions.recordOf(userId),
	]);
	if (!user) throw new DomainError('NOT_FOUND', 'User not found');
	return { ...user, record };
}

/**
 * Deletes an account: scrubs it here (see `usersRepo.deleteAccount`), then removes it at the auth vendor.
 * Refuses the last admin. Safe to repeat: the vendor step is retried by `resolveCaller` if it fails here.
 * Deleting a "Former member" again removes the row for good when no place, suggestion, photo or history entry
 * refers to it. A first delete always keeps the row: it stops a token that still works from creating a fresh account.
 */
export async function deleteAccount(ctx: Ctx, userId: string) {
	const user = await userOr404(ctx, userId);
	const alreadyDeleted = Boolean(user.deletedAt);
	if (!alreadyDeleted) {
		if (user.role === 'ADMIN' && (await ctx.repos.users.countAdmins()) <= 1)
			throw new DomainError(
				'CONFLICT',
				"Can't delete the last admin; make someone else admin first",
			);
		await ctx.repos.users.deleteAccount(userId);
	}
	// Purge only after the vendor confirmed the deletion; a row from another provider is never purged.
	let vendorGone = false;
	if (user.authProvider === ctx.auth.name)
		await ctx.auth.deleteUser(user.authSubject).then(
			() => {
				vendorGone = true;
			},
			(err) => {
				console.error('auth provider delete failed; it will be retried on the next request', err);
			},
		);
	if (!alreadyDeleted || !vendorGone) return;
	const detail = await ctx.repos.users.findWithActivity(userId);
	if (!detail) return;
	const { suggestions, reviewedSuggestions, images, createdPlaces, placeEvents } = detail._count;
	if (suggestions + reviewedSuggestions + images + createdPlaces + placeEvents === 0)
		await ctx.repos.users.purge(userId);
}

/**
 * The person deleted their account at the auth vendor, so delete it here too. The vendor also reports the accounts that
 * `deleteAccount` removed there, and may report one twice. Those are done already: a second `deleteAccount` would purge the row.
 */
export async function accountDeletedAtProvider(ctx: Ctx, subject: string) {
	const user = await ctx.repos.users.findByIdentity(ctx.auth.name, subject);
	if (user && !user.deletedAt) await deleteAccount(ctx, user.id);
}
