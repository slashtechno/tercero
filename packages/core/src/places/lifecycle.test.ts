import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { deleteCommunity, updateCommunity } from '../communities/service.ts';
import { moderateImage } from '../images/service.ts';
import { findLikelyDuplicates } from '../suggestions/checks.ts';
import { reviewSuggestion, submitSuggestion } from '../suggestions/service.ts';
import { fixture, hasDb, placeInput } from '../test-db.ts';
import { setUserRole } from '../users/service.ts';
import { createPlace, deletePlace, mergePlaces, patchPlace, setPlaceStatus } from './service.ts';

// The place lifecycle: a merged place is final. See `assertNotMerged` in service.ts.
describe.skipIf(!hasDb)('place lifecycle', () => {
	let f: Awaited<ReturnType<typeof fixture>>;
	const actor = () => ({ userId: f.staff.id });
	const make = (name: string) =>
		createPlace(f.ctx, f.community.id, placeInput(name), null, actor());
	beforeAll(async () => {
		f = await fixture(`life${Date.now()}`);
	});
	afterAll(() => f.cleanup());

	it('gives a place the address of its name, also after a rename', async () => {
		const [first, second] = [await make('Twin Café'), await make('Twin Café')];
		expect([first.slug, second.slug]).toEqual(['twin-cafe', 'twin-cafe-2']);
		const save = async (id: string, patch: object) =>
			(await patchPlace(f.ctx, id, patch, actor())).slug;
		expect(await save(second.id, { phone: '555' })).toBe('twin-cafe-2');
		expect(await save(first.id, { name: 'Solo Café' })).toBe('solo-cafe');
		const city = await updateCommunity(f.ctx, f.community.id, { name: 'lifecycle New Name' });
		expect(city.slug).toBe('lifecycle-new-name');
	});

	it('keeps a merged place removed, locked, and out of reach for edits and suggestions', async () => {
		const [a, b] = [await make('Place A'), await make('Place B')];
		await mergePlaces(f.ctx, a.id, b.id, actor());
		await expect(setPlaceStatus(f.ctx, a.id, 'PUBLISHED', actor())).rejects.toMatchObject({
			code: 'CONFLICT',
		});
		await expect(patchPlace(f.ctx, a.id, { name: 'Renamed' }, actor())).rejects.toMatchObject({
			code: 'CONFLICT',
		});
		await expect(
			submitSuggestion(
				f.ctx,
				{ type: 'REPORT_CLOSED', placeId: a.id, payload: { reason: 'x' }, note: '' },
				f.user.id,
			),
		).rejects.toMatchObject({ code: 'CONFLICT' });
	});

	it('refuses a merge that would make two places point at each other', async () => {
		const [a, b, c] = [await make('Loop A'), await make('Loop B'), await make('Loop C')];
		await mergePlaces(f.ctx, a.id, b.id, actor());
		await expect(mergePlaces(f.ctx, c.id, a.id, actor())).rejects.toMatchObject({
			code: 'CONFLICT',
		});
		await expect(mergePlaces(f.ctx, b.id, a.id, actor())).rejects.toMatchObject({
			code: 'CONFLICT',
		});
	});

	it('keeps the cover when a photo is approved or a place is merged in', async () => {
		const [a, b] = [await make('Photo A'), await make('Photo B')];
		const photo = (placeId: string, key: string, status: 'PENDING' | 'APPROVED') =>
			f.db.placeImage.create({
				data: { placeId, storageKey: `${placeId}/${key}`, width: 1, height: 1, status },
			});
		// The older photo waits longest, so without an order of its own it would win.
		const late = await photo(a.id, 'late', 'PENDING');
		await photo(b.id, 'other', 'APPROVED');
		const cover = await photo(a.id, 'cover', 'APPROVED');
		await moderateImage(f.ctx, late.id, 'APPROVED', f.staff.id);
		const { images } = await mergePlaces(f.ctx, b.id, a.id, actor());
		expect(images.map((i) => i.storageKey.split('/')[1])).toEqual(['cover', 'late', 'other']);
		expect(images[0]?.id).toBe(cover.id);
	});

	it('tells the reviewer when a removed place is suggested again', async () => {
		const gone = await make('Gone Café');
		await setPlaceStatus(f.ctx, gone.id, 'REMOVED', actor());
		const similar = await findLikelyDuplicates(f.ctx, f.community.id, {
			name: 'Gone Café',
			location: { lat: 1, lng: 1 },
		});
		expect(similar).toMatchObject([{ id: gone.id, status: 'REMOVED' }]);
	});

	it('deletes a place with everything about it, and nothing else', async () => {
		const sent = await submitSuggestion(
			f.ctx,
			{
				type: 'NEW_PLACE',
				communityId: f.community.id,
				payload: placeInput('Doomed'),
				note: '',
			},
			f.user.id,
		);
		await reviewSuggestion(f.ctx, sent.id, {
			decision: 'APPROVED',
			note: '',
			reviewedById: f.staff.id,
		});
		const { placeId } = await f.db.suggestion.findUniqueOrThrow({ where: { id: sent.id } });
		if (!placeId) throw new Error('The approved suggestion has no place');
		const [duplicate, other] = [await make('Doomed twin'), await make('Bystander')];
		await mergePlaces(f.ctx, duplicate.id, placeId, actor());
		await submitSuggestion(
			f.ctx,
			{ type: 'REPORT_CLOSED', placeId, payload: { reason: 'x' }, note: '' },
			f.user.id,
		);
		await f.db.favorite.create({ data: { placeId, userId: f.user.id } });
		await f.db.checkIn.create({ data: { placeId, userId: f.user.id } });
		await f.db.placeImage.create({ data: { placeId, storageKey: 'doomed', width: 1, height: 1 } });

		const files: string[] = [];
		const storage = { delete: async (key: string) => void files.push(key) };
		await deletePlace({ ...f.ctx, storage: storage as unknown as typeof f.ctx.storage }, placeId);

		const where = { placeId };
		const left = await Promise.all([
			f.db.suggestion.count({ where }),
			f.db.placeEvent.count({ where }),
			f.db.favorite.count({ where }),
			f.db.checkIn.count({ where }),
			f.db.placeImage.count({ where }),
			f.db.place.count({ where: { id: { in: [placeId, duplicate.id] } } }),
		]);
		expect(left).toEqual([0, 0, 0, 0, 0, 0]);
		expect(files).toEqual(['doomed']);
		expect(await f.db.place.count({ where: { id: other.id } })).toBe(1);
	});

	it('deletes an empty city with its decided suggestions, but not while one waits', async () => {
		const slug = `empty${Date.now()}`;
		const city = await f.db.community.create({ data: { slug, name: slug, lat: 0, lng: 0 } });
		const sent = await submitSuggestion(
			f.ctx,
			{
				type: 'NEW_PLACE',
				communityId: city.id,
				payload: placeInput('Nowhere'),
				note: '',
			},
			f.user.id,
		);
		await expect(deleteCommunity(f.ctx, city.id)).rejects.toMatchObject({ code: 'CONFLICT' });
		await f.db.suggestion.update({ where: { id: sent.id }, data: { status: 'REJECTED' } });
		await deleteCommunity(f.ctx, city.id);
		expect(await f.db.suggestion.count({ where: { id: sent.id } })).toBe(0);
	});

	it('does not change the role of a deleted account', async () => {
		await f.db.user.update({ where: { id: f.user.id }, data: { deletedAt: new Date() } });
		await expect(setUserRole(f.ctx, f.user.id, 'ADMIN')).rejects.toMatchObject({
			code: 'CONFLICT',
		});
	});
});
