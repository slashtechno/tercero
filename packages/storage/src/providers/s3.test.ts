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

describe('s3 list', () => {
	const xml = (body: string) =>
		vi.stubGlobal(
			'fetch',
			vi.fn(async () => new Response(body, { status: 200 })),
		);

	it('reads keys and sizes, unescaping XML, and returns the continuation token while truncated', async () => {
		xml(`<ListBucketResult><IsTruncated>true</IsTruncated><NextContinuationToken>tok&amp;1</NextContinuationToken>
			<Contents><Key>places/a/x&amp;y.webp</Key><Size>12</Size></Contents>
			<Contents><Key>places/a/z.webp</Key><Size>7</Size></Contents></ListBucketResult>`);
		const page = await provider.list({ prefix: 'places/', limit: 2 });
		expect(page.items).toEqual([
			{ key: 'places/a/x&y.webp', bytes: 12 },
			{ key: 'places/a/z.webp', bytes: 7 },
		]);
		expect(page.nextCursor).toBe('tok&1');
	});

	it('reads a single object, a numeric-looking key and numeric entities', async () => {
		xml(`<ListBucketResult><IsTruncated>false</IsTruncated>
			<Contents><Key>2026</Key><Size>5</Size></Contents></ListBucketResult>`);
		expect(await provider.list({ prefix: '', limit: 1 })).toEqual({
			items: [{ key: '2026', bytes: 5 }],
			nextCursor: null,
		});
		xml(
			'<ListBucketResult><Contents><Key>it&#39;s.webp</Key><Size>1</Size></Contents></ListBucketResult>',
		);
		expect((await provider.list({ prefix: '', limit: 1 })).items[0]?.key).toBe("it's.webp");
	});

	it('ends when the listing is not truncated, and sends the prefix, limit and token', async () => {
		xml('<ListBucketResult><IsTruncated>false</IsTruncated></ListBucketResult>');
		const page = await provider.list({ prefix: 'places/', limit: 5, cursor: 'abc' });
		expect(page).toEqual({ items: [], nextCursor: null });
		const url = new URL(
			String(
				(vi.mocked(fetch).mock.calls[0] as unknown[])[0] instanceof Request
					? ((vi.mocked(fetch).mock.calls[0] as unknown[])[0] as Request).url
					: (vi.mocked(fetch).mock.calls[0] as unknown[])[0],
			),
		);
		expect(url.searchParams.get('prefix')).toBe('places/');
		expect(url.searchParams.get('max-keys')).toBe('5');
		expect(url.searchParams.get('continuation-token')).toBe('abc');
	});

	it('throws when the listing fails', async () => {
		respondWith(403);
		await expect(provider.list({ prefix: 'places/', limit: 5 })).rejects.toThrow('403');
	});
});
