import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { fixture, hasDb, placeInput } from '../test-db.ts';
import {
	MAX_PENDING_SUGGESTIONS,
	reviewSuggestion,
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

	it('approving a NEW_PLACE creates the place and bumps trust', async () => {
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
		expect((await f.ctx.repos.users.findById(f.user.id))?.trustScore).toBe(1);

		await expect(
			reviewSuggestion(f.ctx, s.id, { decision: 'REJECTED', note: '', reviewedById: null }),
		).rejects.toThrow(/already/);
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
