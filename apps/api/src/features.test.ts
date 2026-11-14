import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';

const files = (dir: string): string[] =>
	readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
		e.isDirectory()
			? files(join(dir, e.name))
			: /\.routes\.ts$/.test(e.name)
				? [join(dir, e.name)]
				: [],
	);
const routeFiles = files(join(import.meta.dirname, 'features'));

/** Handlers report errors as DomainError, so every refusal has one shape. HTTP-level checks live in middleware/. */
it('no route file throws HTTPException', () => {
	const bad = routeFiles.filter((f) => readFileSync(f, 'utf8').includes('HTTPException'));
	expect(bad).toEqual([]);
});

/** A raw `c.req.param('id')` skips validation, so a bad id reaches the database. */
it('no route file reads an id without validating it', () => {
	const bad = routeFiles.filter((f) =>
		/c\.req\.param\('(id|placeId)'\)/.test(readFileSync(f, 'utf8')),
	);
	expect(bad).toEqual([]);
});
