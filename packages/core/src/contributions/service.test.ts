import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createPlace } from '../places/service.ts';
import { reviewSuggestion, submitSuggestion } from '../suggestions/service.ts';
import { fixture, hasDb, placeInput } from '../test-db.ts';
import { listContributions } from './service.ts';

describe.skipIf(!hasDb)('contributions', () => {
	let f: Awaited<ReturnType<typeof fixture>>;
	beforeAll(async () => {
		f = await fixture(`c${Date.now()}`);
	});
	afterAll(() => f.cleanup());

	it('lists suggestions and direct changes together, each once, over pages', async () => {
		const suggest = (name: string) =>
			submitSuggestion(
				f.ctx,
				{
					type: 'NEW_PLACE',
					communityId: f.community.id,
					note: '',
					payload: placeInput(name, f.category.slug),
				},
				f.staff.id,
			);
		const add = (name: string) =>
			createPlace(f.ctx, f.community.id, placeInput(name, f.category.slug), f.staff.id, {
				userId: f.staff.id,
			});
		await add('Added first');
		const sent = await suggest('Suggested second');
		await add('Added third');
		// Approving your own suggestion also writes to the change log.
		await reviewSuggestion(f.ctx, sent.id, {
			decision: 'APPROVED',
			note: '',
			reviewedById: f.staff.id,
		});

		const kinds: string[] = [];
		let cursor: string | undefined;
		do {
			const page = await listContributions(f.ctx, f.staff.id, { limit: 1, cursor });
			kinds.push(...page.items.map((i) => i.kind));
			cursor = page.nextCursor ?? undefined;
		} while (cursor);
		expect(kinds).toEqual(['CHANGE', 'SUGGESTION', 'CHANGE']);
	});
});
