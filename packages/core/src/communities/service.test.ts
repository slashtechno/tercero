import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createPlace, patchPlace, setPlaceStatus } from '../places/service.ts';
import { reviewSuggestion, submitSuggestion } from '../suggestions/service.ts';
import { fixture, hasDb, north, placeInput } from '../test-db.ts';
import { requestCity } from './requests.ts';
import { createCommunity, deleteCommunity, updateCommunity } from './service.ts';

// The pin decides the city. The test city reaches 25 km from its centre, and the second one is inside it.
describe.skipIf(!hasDb)('splitting and combining cities', () => {
	let f: Awaited<ReturnType<typeof fixture>>;
	const actor = () => ({ userId: f.staff.id });
	const make = (name: string, km: number) =>
		createPlace(f.ctx, placeInput(name, { location: north(km) }), null, actor());
	const suggest = (name: string, km: number) =>
		submitSuggestion(
			f.ctx,
			{ type: 'NEW_PLACE', payload: placeInput(name, { location: north(km) }), note: '' },
			f.user.id,
		);
	const cityOf = async (id: string) => (await f.ctx.repos.places.findById(id))?.communityId;
	const filedUnder = async (id: string) =>
		(await f.ctx.repos.suggestions.findById(id))?.community.id;
	const addCity = (name: string, km: number, radiusKm: number) =>
		createCommunity(f.ctx, {
			name: `${name} ${Date.now()}`,
			description: '',
			center: north(km),
			radiusKm,
			timezone: 'UTC',
		});
	beforeAll(async () => {
		f = await fixture(`city${Date.now()}`);
	});
	afterAll(() => f.cleanup());

	it('moves what is in a new city to it, and back when that city is deleted', async () => {
		const stays = await make('Library', 1);
		const [gone, moves] = [await make('Harbor Café', 18), await make('Harbor Café', 18)];
		await setPlaceStatus(f.ctx, gone.id, 'REMOVED', actor());
		const about = await submitSuggestion(
			f.ctx,
			{ type: 'UPDATE_PLACE', placeId: moves.id, payload: { phone: '1' }, note: '' },
			f.user.id,
		);
		const waiting = await suggest('Pier', 19);
		const confirmed = (await f.ctx.repos.places.findById(moves.id))?.verifiedAt;

		const added = await addCity('North', 20, 5);
		expect(added.moved).toBe(2);
		expect(await cityOf(stays.id)).toBe(f.community.id);
		for (const id of [moves.id, gone.id]) expect(await cityOf(id)).toBe(added.id);
		for (const { id } of [about, waiting]) expect(await filedUnder(id)).toBe(added.id);
		const moved = await f.ctx.repos.places.findById(moves.id);
		// The listed place gets the plain address, not the removed one. Moving is not a confirmation.
		expect([moved?.slug, moved?.verifiedAt]).toEqual(['harbor-cafe', confirmed]);

		// The old city has the same name in it by now, so the address gets a number on the way back.
		await make('Harbor Café', 2);
		await deleteCommunity(f.ctx, added.id);
		expect(await cityOf(moves.id)).toBe(f.community.id);
		expect((await f.ctx.repos.places.findById(moves.id))?.slug).toBe('harbor-cafe-2');
		for (const { id } of [about, waiting]) expect(await filedUnder(id)).toBe(f.community.id);
	});

	it('refuses to delete a city when something in it would have none, and moves nothing', async () => {
		const far = await addCity('Far', 40, 25);
		const [near, alone] = [await make('Halfway', 21), await make('Alone', 45)];
		expect([await cityOf(near.id), await cityOf(alone.id)]).toEqual([far.id, far.id]);
		await expect(deleteCommunity(f.ctx, far.id)).rejects.toMatchObject({ code: 'CONFLICT' });
		expect(await cityOf(near.id)).toBe(far.id);

		// A larger area on its own takes nothing from a city that is closer. It makes the delete possible.
		const wider = await updateCommunity(f.ctx, f.community.id, { radiusKm: 60 });
		expect(wider.moved).toBe(0);
		await deleteCommunity(f.ctx, far.id);
		expect(await cityOf(alone.id)).toBe(f.community.id);
		await updateCommunity(f.ctx, f.community.id, { radiusKm: 25 });
		expect(await cityOf(alone.id)).toBe(f.community.id);
	});

	it('refuses to delete a city while only a suggestion would be left, and drops one that was decided', async () => {
		const far = await addCity('Lone', 60, 5);
		const { id } = await suggest('Kiosk', 60);
		await expect(deleteCommunity(f.ctx, far.id)).rejects.toMatchObject({ code: 'CONFLICT' });
		await reviewSuggestion(f.ctx, id, {
			decision: 'REJECTED',
			note: '',
			reviewedById: f.staff.id,
		});
		await deleteCommunity(f.ctx, far.id);
		expect(await f.db.suggestion.count({ where: { id } })).toBe(0);
	});

	it('counts a person once per city, and tells them when a city covers it', async () => {
		const wanted = { name: 'Lakeside, Some County', ...north(80) };
		await expect(requestCity(f.ctx, f.user.id, { ...wanted, ...north(1) })).rejects.toMatchObject({
			code: 'CONFLICT',
		});
		for (const id of [f.user.id, f.user.id, f.staff.id]) await requestCity(f.ctx, id, wanted);
		const asked = async () =>
			(await f.ctx.repos.cityRequests.byCity()).find((r) => r.lat === wanted.lat);
		expect(await asked()).toMatchObject({ name: wanted.name, people: 2 });

		await requestCity(f.ctx, f.user.id, { name: 'Lakeside, again', ...north(81) });
		const sent = f.outbox.length;
		const added = await addCity('Lake', 80, 5);
		// One email: the second point is in the same city, and the other member has no address.
		expect(f.outbox.length).toBe(sent + 1);
		expect(await asked()).toBeUndefined();
		expect(f.outbox.at(-1)).toMatchObject({ subject: expect.stringMatching(/^Lakeside/) });
		const { items } = await f.ctx.repos.notifications.listForUser(f.user.id, { limit: 1 });
		expect(items[0]?.payload).toEqual({ communitySlug: added.slug, cityName: 'Lakeside' });
		await deleteCommunity(f.ctx, added.id);
	});

	it('follows the pin of an edit and of a correction, and refuses a new place outside every city', async () => {
		const added = await addCity('East', 20, 5);
		const place = await make('Mover', 3);
		expect((await patchPlace(f.ctx, place.id, { location: north(20) }, actor())).communityId).toBe(
			added.id,
		);
		// Outside every city it stays where it was.
		await patchPlace(f.ctx, place.id, { location: north(300) }, actor());
		expect(await cityOf(place.id)).toBe(added.id);
		await patchPlace(f.ctx, place.id, { location: north(3) }, actor());

		await expect(suggest('Nowhere', 300)).rejects.toMatchObject({ code: 'INVALID' });
		const sent = await suggest('Misplaced', 4);
		const reviewed = await reviewSuggestion(f.ctx, sent.id, {
			decision: 'APPROVED',
			note: '',
			reviewedById: f.staff.id,
			payload: placeInput('Misplaced', { location: north(20) }),
		});
		expect(reviewed.community.id).toBe(added.id);
		expect(await cityOf(reviewed.placeId ?? '')).toBe(added.id);
		await deleteCommunity(f.ctx, added.id);
	});
});
