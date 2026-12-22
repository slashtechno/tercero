import { expect, it } from 'vitest';
import { installSteps } from './install-steps.ts';

const mac = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)';

it('gives steps only for browsers that can install but have no dialog', () => {
	const safari = `${mac} AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15`;
	expect(installSteps(safari, false)?.[1]).toBe('Choose Add to Dock.');
	expect(installSteps(safari, true)?.[1]).toBe('Tap Add to Home Screen.'); // an iPad
	const chrome = `${mac} AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36`;
	expect(installSteps(chrome, false)).toBeNull();
	const firefox = 'Mozilla/5.0 (Android 16; Mobile; rv:145.0) Gecko/145.0 Firefox/145.0';
	expect(installSteps(firefox, true)).not.toBeNull();
});
