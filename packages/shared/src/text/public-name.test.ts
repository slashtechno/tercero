import { describe, expect, it } from 'vitest';
import { defaultPublicName } from './public-name.ts';

describe('defaultPublicName', () => {
	it('uses first name and last initial, never the full last name', () => {
		expect(defaultPublicName({ firstName: 'Ana', lastName: 'Rodríguez' })).toBe('Ana R.');
		expect(defaultPublicName({ firstName: 'Ana' })).toBe('Ana');
	});
	it('never uses a name that reads as a staff role', () => {
		expect(defaultPublicName({ firstName: 'Moderator', username: 'ana_r' })).toBe('ana_r');
		expect(defaultPublicName({ username: 'Admin' })).toBe('Member');
	});
	it('falls back to username, then "Member"', () => {
		expect(defaultPublicName({ username: 'ana_r' })).toBe('ana_r');
		expect(defaultPublicName({})).toBe('Member');
	});
});
