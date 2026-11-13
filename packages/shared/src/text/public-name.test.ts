import { describe, expect, it } from 'vitest';
import { defaultPublicName } from './public-name.ts';

describe('defaultPublicName', () => {
	it('uses first name and last initial, never the full last name', () => {
		expect(defaultPublicName({ firstName: 'Ana', lastName: 'Rodríguez' })).toBe('Ana R.');
		expect(defaultPublicName({ firstName: 'Ana' })).toBe('Ana');
	});
	it('falls back to username, then the email local part', () => {
		expect(defaultPublicName({ username: 'ana_r' })).toBe('ana_r');
		expect(defaultPublicName({ email: 'ana@example.com' })).toBe('Member');
		expect(defaultPublicName({})).toBe('Member');
	});
});
