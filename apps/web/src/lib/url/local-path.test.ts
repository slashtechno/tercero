import { expect, it } from 'vitest';
import { localPath } from './local-path.ts';

const here = new URL('https://app.test/sign-in');

it('keeps a page on this site and refuses every way to write another one', () => {
	expect(localPath('/c/demo?q=tea&open=1', here)).toBe('/c/demo?q=tea&open=1');
	for (const trick of [
		'https://evil.test',
		'//evil.test',
		'/\\evil.test',
		'/\t/evil.test',
		'/.//evil.test',
	])
		expect(localPath(trick, here), JSON.stringify(trick)).toBeNull();
});
