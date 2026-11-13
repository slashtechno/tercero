import { brand } from '@tercero/shared/brand';

const KEY = `${brand.slug}:community`;
const OPENED = `${brand.slug}:auto-opened`;

/** Remembers the last community so the app opens where the user left off (once per app session). */
export const lastCommunity = {
	get: () => {
		try {
			return localStorage.getItem(KEY);
		} catch {
			return null;
		}
	},
	set: (slug: string) => {
		try {
			localStorage.setItem(KEY, slug);
		} catch {}
	},
	/** True the first time it's called in a session, so "Back" to the home page doesn't bounce away again. */
	claimAutoOpen: () => {
		try {
			if (sessionStorage.getItem(OPENED)) return false;
			sessionStorage.setItem(OPENED, '1');
			return true;
		} catch {
			return false;
		}
	},
};
