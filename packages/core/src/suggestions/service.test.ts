import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { fixture, hasDb } from '../test-db.ts';
import { reviewSuggestion, submitSuggestion, withdrawSuggestion } from './service.ts';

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
				payload: {
					name: 'Corner Café',
					categorySlug: f.category.slug,
					location: { lat: 1, lng: 2 },
					description: '',
					address: '',
					website: '',
					phone: '',
					attributes: { wifi: true },
					hours: null,
					tagSlugs: [],
				},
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
		expect((await withdrawSuggestion(f.ctx, s.id)).status).toBe('WITHDRAWN');
		await expect(withdrawSuggestion(f.ctx, s.id)).rejects.toThrow();
	});
});
