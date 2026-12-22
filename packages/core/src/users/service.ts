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

/** Admin-only change of someone's public name. A deleted account keeps "Former member". */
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

/**
 * Who a verified token belongs to. Creates the account on first sight, and pulls the vendor's current email and
 * names at most once a day (best effort: a vendor outage never fails a request), so nothing depends on the
 * vendor pushing changes to us. A deleted account stays deleted; if the vendor still has it (the delete call
 * failed earlier), finish removing it there now.
 */
/** True when this verified email is listed in ADMIN_EMAILS. The dev provider never sets `emailVerified`. */
export function isBootstrapAdmin(identity: { email?: string; emailVerified?: boolean }): boolean {
	if (!identity.emailVerified || !identity.email) return false;
	const list = (readVar('ADMIN_EMAILS') ?? '').split(',').map((e) => e.trim().toLowerCase());
	return list.includes(identity.email.toLowerCase());
}

export async function resolveCaller(
	ctx: Ctx,
	subject: { provider: string; subject: string },
): Promise<Caller> {
	const { users } = ctx.repos;
	let bootstrapAdmin = false;
	let user = await users.findOrCreateByIdentity(subject, async () => {
		const identity = await ctx.auth.fetchIdentity(subject.subject);
		bootstrapAdmin = isBootstrapAdmin(identity);
		return identity;
	});
	if (bootstrapAdmin && user.role !== 'ADMIN') user = await users.setRole(user.id, 'ADMIN');
	if (user.deletedAt) {
		await ctx.auth.deleteUser(subject.subject).catch(() => {});
		return { deleted: true };
	}
	const age = Date.now() - (user.identitySyncedAt?.getTime() ?? 0);
	if (age > IDENTITY_TTL_MS) {
		try {
			const identity = await withTimeout(ctx.auth.fetchIdentity(subject.subject));
			const { email, firstName, lastName } = identity;
			if (isBootstrapAdmin(identity) && user.role !== 'ADMIN') {
				user = await users.setRole(user.id, 'ADMIN');
			}
			await users.syncFromProvider(subject.provider, subject.subject, {
				email,
				firstName,
				lastName,
			});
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
