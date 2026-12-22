import type { PlacePatch } from '@tercero/shared';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createPlace, patchPlace } from '../places/service.ts';
import { fixture, hasDb, placeInput } from '../test-db.ts';
import { suggestionChecks } from './checks.ts';
import {
	MAX_PENDING_SUGGESTIONS,
	reviewSuggestion,
	reviewSuggestions,
	submitSuggestion,
	withdrawSuggestion,
} from './service.ts';

// Template for DB-backed service tests. Requires `bun run infra:up` + DATABASE_URL; skipped otherwise.
describe.skipIf(!hasDb)('suggestions service', () => {
	let f: Awaited<ReturnType<typeof fixture>>;
	beforeAll(async () => {
		f = await fixture(`t${Date.now()}`);
	});
	afterAll(() => f.cleanup());

	it('approving a NEW_PLACE creates the place and counts for the member', async () => {
		const s = await submitSuggestion(
			f.ctx,
			{
				type: 'NEW_PLACE',
				communityId: f.community.id,
				note: '',
				payload: placeInput('Corner Café', f.category.slug, {
					location: { lat: 1, lng: 2 },
					attributes: { wifi: true },
				}),
			},
			f.user.id,
		);
		expect(s.status).toBe('PENDING');

		const reviewed = await reviewSuggestion(f.ctx, s.id, {
			decision: 'APPROVED',
			note: 'ok',
			reviewedById: null,
		});
		expect(reviewed.status).toBe('APPROVED');
		expect(reviewed.placeId).toBeTruthy();

		const place = await f.ctx.repos.places.findBySlug(f.community.id, 'corner-cafe');
		expect(place?.attributes).toEqual({ wifi: true });
		expect(await f.ctx.repos.suggestions.recordOf(f.user.id)).toEqual({ approved: 1, rejected: 0 });

		await expect(
			reviewSuggestion(f.ctx, s.id, { decision: 'REJECTED', note: '', reviewedById: null }),
		).rejects.toThrow(/already/);
	});

	it('applies a corrected suggestion and keeps what the member sent', async () => {
		const place = await f.ctx.repos.places.findBySlug(f.community.id, 'corner-cafe');
		if (!place) throw new Error('place from previous test missing');
		const send = () =>
			submitSuggestion(
				f.ctx,
				{
					type: 'UPDATE_PLACE',
					placeId: place.id,
					payload: { phone: '555', attributes: { outlets: true } },
					note: '',
				},
				f.user.id,
			);
		const approve = (id: string, payload: Record<string, unknown>) =>
			reviewSuggestion(f.ctx, id, {
				decision: 'APPROVED',
				note: '',
				reviewedById: f.staff.id,
				payload,
			});

		const corrected = await approve((await send()).id, { phone: '556' });
		expect(corrected.payload).toMatchObject({ phone: '555' });
		expect(corrected.appliedPayload).toEqual({ phone: '556' });
		const now = await f.ctx.repos.places.findById(place.id);
		expect([now?.phone, now?.attributes]).toEqual(['556', { wifi: true }]);

		// Opened in the form and approved without a real change: the member is not told it was corrected.
		const same = await approve((await send()).id, { phone: '555', attributes: { outlets: true } });
		expect(same.appliedPayload).toBeNull();
	});

	it('lists what a reviewer should know, and a bulk approval leaves those waiting', async () => {
		const send = (name: string, lat: number, address: string) =>
			submitSuggestion(
				f.ctx,
				{
					type: 'NEW_PLACE',
					communityId: f.community.id,
					note: '',
					payload: placeInput(name, f.category.slug, { location: { lat, lng: 2 }, address }),
				},
				f.user.id,
			);
		// Corner Café is listed at 1, 2 already.
		const again = await send('corner cafe', 1.001, '1 Main St');
		const other = await send('Reading Room', 5, '2 Main St');
		const kinds = async (id: string) => {
			const s = await f.ctx.repos.suggestions.findById(id);
			return s && (await suggestionChecks(f.ctx, s)).map((c) => c.kind);
		};
		expect(await kinds(again.id)).toEqual(['listed']);
		expect(await kinds(other.id)).toEqual([]);

		const results = await reviewSuggestions(f.ctx, [again.id, other.id], {
			decision: 'APPROVED',
			note: '',
			reviewedById: f.staff.id,
		});
		expect(results.map((r) => r.ok)).toEqual([false, true]);
		expect((await f.ctx.repos.suggestions.findById(again.id))?.status).toBe('PENDING');
		await withdrawSuggestion(f.ctx, again.id, f.user.id);
	});

	it('warns only about changes to the same field', async () => {
		const place = await createPlace(
			f.ctx,
			f.community.id,
			placeInput('Overlap Hall', f.category.slug, { location: { lat: 8, lng: 8 } }),
			f.staff.id,
			{ userId: f.staff.id },
		);
		const send = (payload: PlacePatch) =>
			submitSuggestion(
				f.ctx,
				{ type: 'UPDATE_PLACE', placeId: place.id, payload, note: '' },
				f.user.id,
			);
		const phone = await send({ phone: '1' });
		const wifi = await send({ attributes: { wifi: true } });
		const kinds = async (id: string) => {
			const s = await f.ctx.repos.suggestions.findById(id);
			return s && (await suggestionChecks(f.ctx, s)).map((c) => c.kind);
		};
		await patchPlace(f.ctx, place.id, { phone: '2' }, { userId: f.staff.id });
		expect(await kinds(phone.id)).toEqual(['changed_since']);
		expect(await kinds(wifi.id)).toEqual([]);
		const wifiToo = await send({ attributes: { wifi: false } });
		expect(await kinds(wifi.id)).toEqual(['also_suggested']);
		for (const s of [phone, wifi, wifiToo]) await withdrawSuggestion(f.ctx, s.id, f.user.id);
	});

	it('leaves a suggestion waiting when applying it fails', async () => {
		const s = await submitSuggestion(
			f.ctx,
			{
				type: 'NEW_PLACE',
				communityId: f.community.id,
				note: '',
				payload: placeInput('No Such Category', 'gone', { location: { lat: 9, lng: 9 } }),
			},
			f.user.id,
		);
		await expect(
			reviewSuggestion(f.ctx, s.id, { decision: 'APPROVED', note: '', reviewedById: f.staff.id }),
		).rejects.toThrow('Unknown category');
		expect(await f.ctx.repos.suggestions.findById(s.id)).toMatchObject({
			status: 'PENDING',
			reviewedById: null,
		});
		await withdrawSuggestion(f.ctx, s.id, f.user.id);
	});

	it('withdraw only works while pending', async () => {
		const place = await f.ctx.repos.places.findBySlug(f.community.id, 'corner-cafe');
		if (!place) throw new Error('place from previous test missing');
		const s = await submitSuggestion(
			f.ctx,
			{ type: 'REPORT_CLOSED', placeId: place.id, payload: { reason: 'moved away' }, note: '' },
			f.user.id,
		);
		await expect(withdrawSuggestion(f.ctx, s.id, f.staff.id)).rejects.toMatchObject({
			code: 'FORBIDDEN',
		});
		expect((await withdrawSuggestion(f.ctx, s.id, f.user.id)).status).toBe('WITHDRAWN');
		await expect(withdrawSuggestion(f.ctx, s.id, f.user.id)).rejects.toThrow();
	});

	it('applies a suggestion once when two reviews race', async () => {
		const s = await submitSuggestion(
			f.ctx,
			{
				type: 'NEW_PLACE',
				communityId: f.community.id,
				note: '',
				payload: placeInput('Race Track Diner', f.category.slug, { location: { lat: 3, lng: 4 } }),
			},
			f.user.id,
		);
		const approve = () =>
			reviewSuggestion(f.ctx, s.id, { decision: 'APPROVED', note: '', reviewedById: null });
		const results = await Promise.allSettled([approve(), approve()]);
		expect(results.map((r) => r.status).sort()).toEqual(['fulfilled', 'rejected']);
		const places = await f.db.place.count({
			where: { communityId: f.community.id, name: 'Race Track Diner' },
		});
		expect(places).toBe(1);
	});

	it('refuses new suggestions past the pending quota', async () => {
		const place = await f.ctx.repos.places.findBySlug(f.community.id, 'corner-cafe');
		if (!place) throw new Error('place from first test missing');
		const report = () =>
			submitSuggestion(
				f.ctx,
				{ type: 'REPORT_CLOSED', placeId: place.id, payload: { reason: 'closed now' }, note: '' },
				f.staff.id,
			);
		for (let i = 0; i < MAX_PENDING_SUGGESTIONS; i++) await report();
		await expect(report()).rejects.toMatchObject({ code: 'RATE_LIMITED' });
	});

	it('holds the cap when requests arrive at the same time', async () => {
		const place = await f.ctx.repos.places.findBySlug(f.community.id, 'corner-cafe');
		if (!place) throw new Error('place from first test missing');
		const report = () =>
			submitSuggestion(
				f.ctx,
				{ type: 'REPORT_CLOSED', placeId: place.id, payload: { reason: 'closed now' }, note: '' },
				f.user.id,
			);
		const results = await Promise.allSettled(
			Array.from({ length: MAX_PENDING_SUGGESTIONS + 10 }, report),
		);
		expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(MAX_PENDING_SUGGESTIONS);
	});
});
