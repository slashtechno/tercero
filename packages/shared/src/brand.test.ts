import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { expect, it } from 'vitest';

const webSrc = resolve(import.meta.dirname, '../../../apps/web/src');

function files(dir: string): string[] {
	return readdirSync(dir).flatMap((name) => {
		const path = join(dir, name);
		if (statSync(path).isDirectory()) return files(path);
		return /\.(ts|svelte)$/.test(name) ? [path] : [];
	});
}

/** The app name is typed once, in brand.ts. A rename must not leave the old name in the web code. */
it('web code does not hard-code the app name', () => {
	const hits = files(webSrc).flatMap((file) =>
		readFileSync(file, 'utf8')
			.split('\n')
			.filter(
				(line) => /(?<![@\w/-])[Tt]ercero(?![\w/-])/.test(line) && !/^\s*(\/\/|\*|\/\*)/.test(line),
			)
			.map((line) => `${file.replace(webSrc, '')}: ${line.trim()}`),
	);
	expect(hits).toEqual([]);
});
