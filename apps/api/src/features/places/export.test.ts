import { describe, expect, it } from 'vitest';
import { placesCsv } from './export.ts';

const row = (over: Partial<Parameters<typeof placesCsv>[0][number]> = {}) => ({
	id: '1',
	slug: 'a',
	name: 'A',
	status: 'PUBLISHED',
	address: '',
	lat: 37.1,
	lng: -122.4,
	website: '',
	phone: '',
	description: '',
	attributes: {},
	hours: null,
	verifiedAt: null,
	createdAt: new Date('2026-01-01T00:00:00Z'),
	category: { slug: 'cafe' },
	tags: [],
	...over,
});

describe('placesCsv', () => {
	it('neutralizes formulas in text but not in numbers', () => {
		const csv = placesCsv([row({ name: '=HYPERLINK("x")', phone: '-1' })]);
		expect(csv).toContain(`"'=HYPERLINK(""x"")"`);
		expect(csv).toContain(`'-1`);
		expect(csv).toContain(',-122.4,');
	});
	it('quotes commas and writes CRLF rows', () => {
		const lines = placesCsv([row({ address: '1 Main St, Town' })]).split('\r\n');
		expect(lines).toHaveLength(2);
		expect(lines[1]).toContain('"1 Main St, Town"');
	});
});
