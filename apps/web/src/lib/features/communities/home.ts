import { brand } from '@tercero/shared/brand';

const KEY = `${brand.slug}:city`;

/**
 * The last city: the one whose map and list were last on screen in this browser. A page of a single place does not count,
 * so a link from a friend never changes it. `/c` opens it, and `/add` starts in it. Nothing personal, so it stays through
 * sign-out. Browser only. Without storage (blocked by the browser) there is no last city.
 */
export const home = {
	get() {
		try {
			return localStorage.getItem(KEY);
		} catch {
			return null;
		}
	},
	set(slug: string) {
		try {
			localStorage.setItem(KEY, slug);
		} catch {}
	},
	clear() {
		try {
			localStorage.removeItem(KEY);
		} catch {}
	},
};
