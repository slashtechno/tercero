import { brand } from '@tercero/shared/brand';
import { clearOfflineCache } from '$lib/api/offline-cache.ts';
import { session } from '../session.svelte.ts';

const KEY = `${brand.slug}:dev-user`;

/** Dev-provider sign-in (no Clerk). Used by the /sign-in page when webAuthProvider === 'dev'. */
export function devSignIn(name: string) {
	localStorage.setItem(KEY, name);
	session.status = 'signed-in';
	session.subject = name;
	session.displayName = name;
	session.extraHeaders = () => ({ 'x-dev-user': name });
	session.signOut = async () => {
		localStorage.removeItem(KEY);
		clearOfflineCache();
		session.status = 'signed-out';
		session.subject = null;
		session.displayName = null;
		session.extraHeaders = () => ({});
	};
}
