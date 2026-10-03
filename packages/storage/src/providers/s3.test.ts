import { afterEach, describe, expect, it, vi } from 'vitest';
import { s3StorageProvider } from './s3.ts';

const provider = s3StorageProvider({
	endpoint: 'https://example.r2.cloudflarestorage.com',
	region: 'auto',
	bucket: 'b',
	accessKeyId: 'k',
	secretAccessKey: 's',
	publicBaseUrl: 'https://cdn.example.com',
});

afterEach(() => vi.unstubAllGlobals());
const respondWith = (status: number) =>
	vi.stubGlobal(
		'fetch',
		vi.fn(async () => new Response(null, { status })),
	);

describe('s3 exists', () => {
	it('is true for 200 and false for 404', async () => {
		respondWith(200);
		expect(await provider.exists('a.webp')).toBe(true);
		respondWith(404);
		expect(await provider.exists('a.webp')).toBe(false);
	});

	it('throws on credential or server errors instead of reporting "missing"', async () => {
		respondWith(403);
		await expect(provider.exists('a.webp')).rejects.toThrow('403');
		respondWith(500);
		await expect(provider.exists('a.webp')).rejects.toThrow('500');
	});
});
