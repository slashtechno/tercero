import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { assertMove, moves } from './transitions.ts';

it('allows listed moves and refuses the rest', () => {
	expect(() => assertMove('place', 'PUBLISHED', 'CLOSED')).not.toThrow();
	expect(() => assertMove('place', 'ARCHIVED', 'PUBLISHED')).not.toThrow();
	expect(() => assertMove('place', 'ARCHIVED', 'CLOSED')).toThrow('cannot become');
	expect(() => assertMove('image', 'REJECTED', 'APPROVED', 'photo')).toThrow('photo');
	expect(() => assertMove('image', 'PENDING', 'APPROVED')).not.toThrow();
	expect(() => assertMove('suggestion', 'APPROVED', 'APPROVED')).toThrow();
	expect(() => assertMove('suggestion', 'WITHDRAWN', 'PENDING')).toThrow();
});

it('only lists moves between known states', () => {
	for (const table of Object.values(moves))
		for (const targets of Object.values(table))
			for (const to of targets) expect(Object.keys(table)).toContain(to);
});

/** A service that writes a status without checking the table brings the old ad-hoc checks back. */
it('every status write in core goes through assertMove', () => {
	const writes = ['repos.places.setStatus(', 'repos.images.setStatus('];
	const files = (dir: string): string[] =>
		readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
			e.isDirectory()
				? files(join(dir, e.name))
				: /\.ts$/.test(e.name) && !/test/.test(e.name)
					? [join(dir, e.name)]
					: [],
		);
	const bad = files(import.meta.dirname).filter((f) => {
		const text = readFileSync(f, 'utf8');
		return writes.some((w) => text.includes(w)) && !text.includes('assertMove(');
	});
	expect(bad).toEqual([]);
});
