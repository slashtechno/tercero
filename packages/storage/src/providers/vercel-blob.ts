import { del, put } from '@vercel/blob';
import type { StorageProvider } from '../provider.ts';

/**
 * Vercel Blob. Public URLs are assigned by Vercel, so `publicUrl(key)` cannot be derived from the key:
 * the API stores the URL returned by put() (see core/images). Keys are used as pathnames.
 */
export function vercelBlobStorageProvider(opts: { token: string }): StorageProvider {
	const urls = new Map<string, string>();
	return {
		name: 'vercel-blob',
		async put(key, body, contentType) {
			const blob = await put(key, Buffer.from(body), {
				access: 'public',
				contentType,
				token: opts.token,
				addRandomSuffix: false,
			});
			urls.set(key, blob.url);
			return { key, url: blob.url };
		},
		async delete(key) {
			const url = urls.get(key) ?? key;
			await del(url, { token: opts.token });
		},
		publicUrl(key) {
			return urls.get(key) ?? key;
		},
	};
}
