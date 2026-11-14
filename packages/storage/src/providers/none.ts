import type { StorageProvider } from '../provider.ts';

/**
 * Storage turned off (STORAGE_PROVIDER unset or `none`). The app runs without photos: no upload, no image URLs.
 * Deleting is a silent no-op so deleting a place still works. Files already stored are left where they are.
 * Checks that need the real store (`exists`, `list`) refuse, so they cannot report a false "missing".
 */
export function noStorageProvider(): StorageProvider {
	const off = () => {
		throw new Error('Photo storage is turned off (STORAGE_PROVIDER is not set)');
	};
	return {
		name: 'none',
		available: false,
		put: async () => off(),
		delete: async () => {},
		list: async () => off(),
		exists: async () => off(),
		publicUrl: () => '',
	};
}
