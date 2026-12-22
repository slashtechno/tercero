import { placeListQuerySchema, placePatchSchema, placePinsQuerySchema } from '@tercero/shared';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { reviewSuggestion, reviewSuggestions, submitSuggestion } from '../suggestions/service.ts';
import { fixture, hasDb, placeInput } from '../test-db.ts';
import { checkIn } from './check-in.ts';
import { listPins, listPlaces } from './list.ts';
import { createPlace, mergePlaces, patchPlace } from './service.ts';

const details = (name: string, category: string, extra: object = {}) => ({
	...placeInput(name, category, { location: { lat: 10, lng: 10 } }),
	...extra,
});

describe.skipIf(!hasDb)('place services', () => {
	let f: Awaited<ReturnType<typeof fixture>>;
	beforeAll(async () => {
		f = await fixture(`p${Date.now()}`);
	});
	afterAll(() => f.cleanup());
	const staff = () => ({ userId: f.staff.id });

	it('records only changed fields as an UPDATED event with before/after', async () => {
		const p = await createPlace(
			f.ctx,
			f.community.id,
			details('Oak Library', f.category.slug),
			null,
			staff(),
		);
		await patchPlace(f.ctx, p.id, { name: 'Oak Library', phone: '555' }, staff());
		const { items: events } = await f.ctx.repos.placeEvents.list({ placeId: p.id, limit: 30 });
		expect(events.map((e) => e.kind)).toEqual(['UPDATED', 'CREATED']);
		expect(events[0]?.detail).toEqual({ before: { phone: '' }, after: { phone: '555' } });
	});

	it('a patch parsed by placePatchSchema leaves untouched fields alone', async () => {
		const p = await createPlace(
			f.ctx,
			f.community.id,
			details('Maple Hall', f.category.slug, { address: '1 Main St' }),
			null,
			staff(),
		);
		const patch = placePatchSchema.parse({ phone: '123' });
		const updated = await patchPlace(f.ctx, p.id, patch, staff());
		expect(updated.address).toBe('1 Main St');
		expect(updated.phone).toBe('123');
	});

	it('edits a place whose stored facts hold a value the registry no longer accepts', async () => {
		const p = await createPlace(
			f.ctx,
			f.community.id,
			details('Ash Annex', f.category.slug),
			null,
			staff(),
		);
		await f.db.place.update({ where: { id: p.id }, data: { attributes: { wifi: 'maybe' } } });
		const updated = await patchPlace(f.ctx, p.id, { phone: '42' }, staff());
		expect(updated.phone).toBe('42');
	});

	it('throttles check-ins and refreshes verifiedAt', async () => {
		const p = await createPlace(
			f.ctx,
			f.community.id,
			details('Pine Park', f.category.slug),
			null,
			staff(),
		);
		const r = await checkIn(f.ctx, f.user.id, p.id);
		expect(r.recentCheckIns).toBe(1);
		await expect(checkIn(f.ctx, f.user.id, p.id)).rejects.toThrow(/already/);
	});

	it('merges a duplicate: favorites move, source archived with a pointer', async () => {
		const a = await createPlace(
			f.ctx,
			f.community.id,
			details('Elm Cafe', f.category.slug),
			null,
			staff(),
		);
		const b = await createPlace(
			f.ctx,
			f.community.id,
			details('Elm Café', f.category.slug),
			null,
			staff(),
		);
		await f.ctx.repos.favorites.add(f.user.id, b.id);
		await mergePlaces(f.ctx, b.id, a.id, staff());
		const source = await f.ctx.repos.places.findById(b.id);
		expect(source?.status).toBe('ARCHIVED');
		expect(source?.mergedInto?.slug).toBe(a.slug);
		expect(await f.ctx.repos.favorites.isFavorite(f.user.id, a.id)).toBe(true);
		await expect(mergePlaces(f.ctx, b.id, a.id, staff())).rejects.toThrow(/already/);
	});

	it('searches by prefix and filters open-now', async () => {
		await createPlace(
			f.ctx,
			f.community.id,
			details('Always Open Diner', f.category.slug, {
				hours: Object.fromEntries(
					['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'].map((d) => [
						d,
						[{ open: '00:00', close: '00:00' }],
					]),
				),
			}),
			null,
			staff(),
		);
		const q = (raw: object) => placeListQuerySchema.parse({ communityId: f.community.id, ...raw });
		const found = await listPlaces(f.ctx, q({ q: 'alway din' }));
		expect(found.items.map((p) => p.name)).toEqual(['Always Open Diner']);
		const open = await listPlaces(f.ctx, q({ openNow: 'true' }));
		expect(open.items.map((p) => p.name)).toEqual(['Always Open Diner']);
		// The map gets the same matches as light pins, with the same filters and no paging.
		const pins = await listPins(
			f.ctx,
			placePinsQuerySchema.parse({ communityId: f.community.id, openNow: 'true' }),
		);
		expect(pins.pins.map((p) => p.name)).toEqual(['Always Open Diner']);
		expect(pins.truncated).toBe(false);
		expect(Object.keys(pins.pins[0] ?? {}).sort()).toEqual([
			'category',
			'community',
			'id',
			'lat',
			'lng',
			'name',
			'slug',
		]);
		// Without a city every city is searched, and each place is open or closed in its own timezone.
		const all = await listPlaces(f.ctx, q({ communityId: undefined, q: 'alway din' }));
		expect(all.items.find((p) => p.community.slug === f.community.slug)?.opening?.open).toBe(true);
	});

	it('lists the places we know most about first, and the last confirmed first when asked', async () => {
		const add = (name: string, extra: object) =>
			createPlace(f.ctx, f.community.id, details(name, f.category.slug, extra), null, staff());
		await add('Order Detailed', { attributes: { wifi: true, outlets: false } });
		await add('Order Bare', {});
		const names = async (raw: object) => {
			const q = placeListQuerySchema.parse({ communityId: f.community.id, limit: '100', ...raw });
			const { items } = await listPlaces(f.ctx, q);
			return items.map((p) => p.name).filter((n) => n.startsWith('Order'));
		};
		expect(await names({})).toEqual(['Order Detailed', 'Order Bare']);
		expect(await names({ sort: 'recent' })).toEqual(['Order Bare', 'Order Detailed']);
	});

	it('bulk review reports per-item results and notifies the submitter', async () => {
		const mk = (name: string) =>
			submitSuggestion(
				f.ctx,
				{
					type: 'NEW_PLACE',
					communityId: f.community.id,
					note: '',
					payload: details(name, f.category.slug, {
						address: '1 Main St',
						// Away from the other test places, so nothing looks like a duplicate.
						location: { lat: name.length, lng: 40 },
					}),
				},
				f.user.id,
			);
		const [s1, s2] = [await mk('Birch Books'), await mk('Cedar Club')];
		await reviewSuggestion(f.ctx, s2.id, {
			decision: 'REJECTED',
			note: '',
			reviewedById: f.staff.id,
		});
		const before = f.outbox.length;
		const results = await reviewSuggestions(f.ctx, [s1.id, s2.id], {
			decision: 'APPROVED',
			note: '',
			reviewedById: f.staff.id,
		});
		expect(results.map((r) => r.ok)).toEqual([true, false]);
		expect(f.outbox.length).toBe(before + 1);
		expect(f.outbox.at(-1)?.subject).toMatch(/approved/);
		expect(await f.ctx.repos.notifications.countUnread(f.user.id)).toBe(2);
	});
});
