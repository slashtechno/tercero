import { mkdir, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { dirname, join, resolve, sep } from 'node:path';
import type { StorageProvider } from '../provider.ts';

const contentTypes: Record<string, string> = {
	webp: 'image/webp',
	jpeg: 'image/jpeg',
	png: 'image/png',
};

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
		available: true,
		async put(key, body) {
			const path = safePath(key);
			await mkdir(dirname(path), { recursive: true });
			await writeFile(path, body);
		},
		async delete(key) {
			await rm(safePath(key), { force: true });
		},
		async list({ prefix, cursor, limit }) {
			const entries = await readdir(root, { recursive: true, withFileTypes: true }).catch(() => []);
			const keys = entries
				.filter((e) => e.isFile())
				.map((e) =>
					join(e.parentPath, e.name)
						.slice(root.length + 1)
						.split(sep)
						.join('/'),
				)
				.filter((k) => k.startsWith(prefix) && (cursor === undefined || k > cursor))
				.sort()
				.slice(0, limit + 1);
			const page = keys.slice(0, limit);
			const items = await Promise.all(
				page.map(async (key) => ({ key, bytes: (await stat(safePath(key))).size })),
			);
			return { items, nextCursor: keys.length > limit ? (page.at(-1) ?? null) : null };
		},
		async exists(key) {
			return stat(safePath(key)).then(
				(s) => s.isFile(),
				() => false,
			);
		},
		publicUrl(key) {
			return `${opts.publicBaseUrl}/${key}`;
		},
		async serve(key) {
			const body = await readFile(safePath(key)).catch(() => null); // files are small (<= 3 MB)
			if (!body) return null;
			return new Response(body, {
				headers: {
					'content-type': contentTypes[key.split('.').pop() ?? ''] ?? 'application/octet-stream',
					'cache-control': 'public, max-age=31536000, immutable',
				},
			});
		},
	};
}
