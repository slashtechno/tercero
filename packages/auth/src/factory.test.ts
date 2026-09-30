import { describe, expect, it } from 'vitest';
import { createAuthProvider, isPrivateHost } from './factory.ts';

const dev = (env: Record<string, string>) => () =>
	createAuthProvider({ AUTH_PROVIDER: 'dev', ...env } as NodeJS.ProcessEnv);

describe('dev auth guard', () => {
	it('accepts localhost and private-network origins, for phone testing over the LAN', () => {
		expect(
			dev({ API_CORS_ORIGINS: 'http://localhost:5173,http://192.168.1.20:5173' }),
		).not.toThrow();
		expect(dev({ API_CORS_ORIGINS: 'http://my-mac.local:5173' })).not.toThrow();
	});

	it('refuses a public origin, or production', () => {
		expect(dev({ API_CORS_ORIGINS: 'https://tercero.example.com' })).toThrow(/AUTH_PROVIDER=dev/);
		expect(
			dev({ API_CORS_ORIGINS: 'http://localhost:5173,https://tercero.example.com' }),
		).toThrow();
		expect(dev({ NODE_ENV: 'production', API_CORS_ORIGINS: 'http://localhost:5173' })).toThrow();
	});

	it('knows which hosts are private', () => {
		for (const h of [
			'localhost',
			'127.0.0.1',
			'10.0.0.5',
			'172.16.0.1',
			'172.31.9.9',
			'192.168.0.9',
		])
			expect(isPrivateHost(h)).toBe(true);
		for (const h of ['172.32.0.1', '8.8.8.8', '192.169.0.1', 'example.com', '10.example.com'])
			expect(isPrivateHost(h)).toBe(false);
	});
});
