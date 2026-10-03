/// <reference types="bun-types" />
import { mkdir, rm } from 'node:fs/promises';
import { dirname, join, resolve, sep } from 'node:path';
import type { StorageProvider } from '../provider.ts';

/** Filesystem storage for local dev and single-box Docker deployments. */
export function localStorageProvider(opts: {
	dir: string;
	publicBaseUrl: string;
}): StorageProvider {
	const root = resolve(opts.dir);
	/** Keeps every key inside `root` (the separator stops a sibling like `uploads-x` from matching `uploads`). */
	const safePath = (key: string) => {
		const p = resolve(join(root, key));
		if (!p.startsWith(root + sep)) throw new Error('invalid key');
		return p;
	};
	return {
		name: 'local',
		async put(key, body, contentType) {
			const path = safePath(key);
			await mkdir(dirname(path), { recursive: true });
			await Bun.write(path, body, { type: contentType } as never);
		},
		async delete(key) {
			await rm(safePath(key), { force: true });
		},
		async exists(key) {
			return Bun.file(safePath(key)).exists();
		},
		publicUrl(key) {
			return `${opts.publicBaseUrl}/${key}`;
		},
		async serve(key) {
			const file = Bun.file(safePath(key));
			if (!(await file.exists())) return null;
			return new Response(file, {
				headers: { 'cache-control': 'public, max-age=31536000, immutable' },
			});
		},
	};
}
