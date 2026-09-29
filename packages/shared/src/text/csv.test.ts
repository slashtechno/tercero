import { describe, expect, it } from 'vitest';
import { csvCell, toCsv } from './csv.ts';

describe('csv', () => {
	it('quotes separators and escapes quotes', () => {
		expect(csvCell('a,b')).toBe('"a,b"');
		expect(csvCell('say "hi"')).toBe('"say ""hi"""');
	});
	it('neutralizes spreadsheet formulas', () => {
		expect(csvCell('=HYPERLINK("x")')).toBe(`"'=HYPERLINK(""x"")"`);
		expect(csvCell('-1')).toBe("'-1");
		expect(csvCell(-122.4)).toBe('-122.4');
	});
	it('writes a header and rows', () => {
		expect(toCsv([{ n: 1 }], [{ header: 'n', value: (r) => r.n }])).toBe('n\r\n1\r\n');
	});
});
