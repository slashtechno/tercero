import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { localStorageProvider } from './local.ts';

describe('local storage list and exists', () => {
	let dir: string;
	let storage: ReturnType<typeof localStorageProvider>;
	const bytes = new Uint8Array([1, 2, 3]);
	beforeAll(async () => {
		dir = await mkdtemp(join(tmpdir(), 'tercero-storage-'));
		storage = localStorageProvider({ dir, publicBaseUrl: 'http://x' });
		for (const key of ['places/a/1.webp', 'places/a/2.webp', 'places/b/3.webp', 'other/4.webp'])
			await storage.put(key, bytes, 'image/webp');
	});
	afterAll(() => rm(dir, { recursive: true, force: true }));

	it('pages through the keys under a prefix, in order, with sizes', async () => {
		const first = await storage.list({ prefix: 'places/', limit: 2 });
		expect(first.items).toEqual([
			{ key: 'places/a/1.webp', bytes: 3 },
			{ key: 'places/a/2.webp', bytes: 3 },
		]);
		const second = await storage.list({
			prefix: 'places/',
			limit: 2,
			cursor: first.nextCursor ?? undefined,
		});
		expect(second.items.map((i) => i.key)).toEqual(['places/b/3.webp']);
		expect(second.nextCursor).toBeNull();
	});

	it('knows which objects exist', async () => {
		expect(await storage.exists('places/a/1.webp')).toBe(true);
		expect(await storage.exists('places/a/nope.webp')).toBe(false);
	});

	it('serves a stored file with its content type, and nothing for a missing one', async () => {
		const res = await storage.serve?.('places/a/1.webp');
		expect(res?.headers.get('content-type')).toBe('image/webp');
		expect(new Uint8Array(await (res as Response).arrayBuffer())).toEqual(bytes);
		expect(await storage.serve?.('places/a/nope.webp')).toBeNull();
	});

	it('lists nothing for a bucket that has no files yet', async () => {
		const empty = localStorageProvider({
			dir: join(dir, 'does-not-exist'),
			publicBaseUrl: 'http://x',
		});
		expect(await empty.list({ prefix: 'places/', limit: 5 })).toEqual({
			items: [],
			nextCursor: null,
		});
	});
});
