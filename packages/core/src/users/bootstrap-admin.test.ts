import { afterEach, describe, expect, it } from 'vitest';
import { isBootstrapAdmin } from './service.ts';

describe('isBootstrapAdmin', () => {
	afterEach(() => {
		delete process.env.ADMIN_EMAILS;
	});

	it('accepts a verified email that is on the list, ignoring case and spaces', () => {
		process.env.ADMIN_EMAILS = 'boss@example.com, Other@Example.com';
		expect(isBootstrapAdmin({ email: 'BOSS@example.com', emailVerified: true })).toBe(true);
		expect(isBootstrapAdmin({ email: 'other@example.com', emailVerified: true })).toBe(true);
	});
	it('rejects an email the provider did not verify', () => {
		process.env.ADMIN_EMAILS = 'boss@example.com';
		expect(isBootstrapAdmin({ email: 'boss@example.com', emailVerified: false })).toBe(false);
		expect(isBootstrapAdmin({ email: 'boss@example.com' })).toBe(false);
	});
	it('rejects everyone when the list is empty or the email is missing', () => {
		expect(isBootstrapAdmin({ email: 'boss@example.com', emailVerified: true })).toBe(false);
		process.env.ADMIN_EMAILS = 'boss@example.com';
		expect(isBootstrapAdmin({ emailVerified: true })).toBe(false);
	});
});
