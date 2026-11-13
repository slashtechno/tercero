import type { StorageProvider } from '@tercero/storage';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createPlace } from '../places/service.ts';
import { fixture, hasDb } from '../test-db.ts';
import { uploadPlaceImage } from './service.ts';

// A tiny valid-looking JPEG header: the upload only sniffs the first bytes.
const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0]);

describe.skipIf(!hasDb)('uploading a photo', () => {
	let f: Awaited<ReturnType<typeof fixture>>;
	let placeId: string;
	beforeAll(async () => {
		f = await fixture(`up${Date.now()}`);
		const place = await createPlace(
			f.ctx,
			f.community.id,
			{
				name: 'Upload place',
				categorySlug: f.category.slug,
				location: { lat: 1, lng: 1 },
				description: '',
				address: '',
				website: '',
				phone: '',
				attributes: {},
				hours: null,
				tagSlugs: [],
			},
			null,
			{ userId: f.staff.id },
		);
		placeId = place.id;
	});
	afterAll(() => f.cleanup());

	const args = () => ({
		placeId,
		body: jpeg,
		width: 10,
		height: 10,
		alt: 'a',
		uploadedById: f.user.id,
		autoApprove: false,
	});

	it('writes the record before the file, so a stored file always has a record', async () => {
		const seen: boolean[] = [];
		const storage = {
			name: 'fake',
			put: async (key: string) => {
				seen.push((await f.db.placeImage.count({ where: { storageKey: key } })) === 1);
			},
		} as unknown as StorageProvider;
		await uploadPlaceImage({ ...f.ctx, storage }, args());
		expect(seen).toEqual([true]);
	});

	it('answers UNAVAILABLE and leaves no record behind when the file cannot be stored', async () => {
		const before = await f.db.placeImage.count({ where: { placeId } });
		const storage = {
			name: 'fake',
			put: async () => {
				throw new Error('bucket down');
			},
		} as unknown as StorageProvider;
		await expect(uploadPlaceImage({ ...f.ctx, storage }, args())).rejects.toMatchObject({
			code: 'UNAVAILABLE',
		});
		expect(await f.db.placeImage.count({ where: { placeId } })).toBe(before);
	});
});
