import { describe, expect, it } from 'vitest';
import { defaultDisplayName } from './display-name.ts';

describe('defaultDisplayName', () => {
	it('uses first name and last initial, never the full last name', () => {
		expect(defaultDisplayName({ firstName: 'Ana', lastName: 'Rodríguez' })).toBe('Ana R.');
		expect(defaultDisplayName({ firstName: 'Ana' })).toBe('Ana');
	});
	it('never uses a name that reads as a staff role', () => {
		expect(defaultDisplayName({ firstName: 'Moderator', username: 'ana_r' })).toBe('ana_r');
		expect(defaultDisplayName({ username: 'Admin' })).toBe('Member');
	});
	it('falls back to username, then "Member"', () => {
		expect(defaultDisplayName({ username: 'ana_r' })).toBe('ana_r');
		expect(defaultDisplayName({})).toBe('Member');
	});
});
