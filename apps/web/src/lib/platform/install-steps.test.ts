import { expect, it } from 'vitest';
import { installSteps } from './install-steps.ts';

const mac = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)';
const iphone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15';
const steps = (agent: string, touch: boolean) => installSteps(agent, touch).map((s) => s.text);

it('gives steps only for browsers that can install but have no dialog', () => {
	const safari = `${mac} AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15`;
	expect(steps(safari, false)).toContain('Choose Add to Dock');
	expect(steps(safari, true)).toContain('Tap Add to Home Screen'); // an iPad
	const chrome = `${mac} AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36`;
	expect(steps(chrome, false)).toEqual([]);
	const firefox = 'Mozilla/5.0 (Android 16; Mobile; rv:145.0) Gecko/145.0 Firefox/145.0';
	expect(steps(firefox, true)).toContain('Tap Add app to Home screen');
});

it('names Safari first on every iPhone, because some browsers there claim to be Safari', () => {
	for (const agent of ['Version/26.0 Mobile/15E148 Safari/604.1', 'CriOS/143.0.0.0 Safari/604.1'])
		expect(steps(`${iphone} ${agent}`, true)[0]).toBe('Open this page in Safari');
});
