import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { submitSuggestion } from '../suggestions/service.ts';
import { fixture, hasDb } from '../test-db.ts';
import { setUserRole } from '../users/service.ts';
import { createPlace, mergePlaces, patchPlace, setPlaceStatus } from './service.ts';

// The place lifecycle: a merged place is final. See `assertNotMerged` in service.ts.
describe.skipIf(!hasDb)('place lifecycle', () => {
	let f: Awaited<ReturnType<typeof fixture>>;
	const actor = () => ({ userId: f.staff.id });
	const make = (name: string) =>
		createPlace(
			f.ctx,
			f.community.id,
			{
				name,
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
			actor(),
		);
	beforeAll(async () => {
		f = await fixture(`life${Date.now()}`);
	});
	afterAll(() => f.cleanup());

	it('keeps a merged place archived, locked, and out of reach for edits and suggestions', async () => {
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

	it('does not change the role of a deleted account', async () => {
		await f.db.user.update({ where: { id: f.user.id }, data: { deletedAt: new Date() } });
		await expect(setUserRole(f.ctx, f.user.id, 'ADMIN')).rejects.toMatchObject({
			code: 'CONFLICT',
		});
	});
});
