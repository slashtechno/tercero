import { weeklyHoursSchema } from '@tercero/shared';
import { describe, expect, it } from 'vitest';
import { toChanges } from './to-changes.ts';

describe('toChanges', () => {
	it('returns only what differs, in reading order', () => {
		const before = { name: 'Owl', phone: '', attributes: { wifi: true, work: 'Ask' } };
		const after = { phone: '555', name: 'Owl', attributes: { wifi: null, work: 'Ask first' } };
		expect(toChanges(before, after)).toEqual([
			{ key: 'phone', label: 'Phone', kind: 'value', before: null, after: '555' },
			{ key: 'wifi', label: 'Wi-Fi and power: Wi-Fi', kind: 'value', before: 'Yes', after: null },
			{
				key: 'work',
				label: 'Wi-Fi and power: note',
				kind: 'text',
				before: 'Ask',
				after: 'Ask first',
			},
		]);
	});

	it('shows what a new place has, without the empty fields', () => {
		const after = { name: 'Owl', categorySlug: 'cafe' as const, website: '', hours: null };
		expect(toChanges(null, after).map((c) => [c.label, 'after' in c && c.after])).toEqual([
			['Name', 'Owl'],
			['Category', 'Café'],
		]);
	});

	it('keeps special dates that are over', () => {
		const hours = weeklyHoursSchema.parse({
			exceptions: [{ from: '2020-01-01', to: '2020-01-01', intervals: [] }],
		});
		expect(toChanges({ hours: weeklyHoursSchema.parse({}) }, { hours })).toMatchObject([
			{ kind: 'hours', after: { exceptions: [{ from: '2020-01-01' }] } },
		]);
	});
});
