const KEY = 'tercero:community';

/** Remembers the last community so the app opens where the user left off. */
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
};
