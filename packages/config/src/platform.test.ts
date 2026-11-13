import { expect, it } from 'vitest';
import { applyWebBuildEnv, platformDefaults, readVar } from './index.ts';

const vercel = {
	VERCEL: '1',
	VERCEL_PROJECT_PRODUCTION_URL: 'tercero.app',
	VERCEL_URL: 'tercero-abc.vercel.app',
};

it('does nothing outside Vercel', () => {
	expect(platformDefaults({})).toEqual({});
});

it('uses the production domain in production and the deployment URL on previews', () => {
	const prod = platformDefaults({ ...vercel, VERCEL_ENV: 'production' });
	expect(prod).toMatchObject({
		PUBLIC_API_BASE_URL: '/api',
		PUBLIC_WEB_ORIGIN: 'https://tercero.app',
		API_CORS_ORIGINS: 'https://tercero.app',
	});
	expect(platformDefaults({ ...vercel, VERCEL_ENV: 'preview' }).PUBLIC_WEB_ORIGIN).toBe(
		'https://tercero-abc.vercel.app',
	);
});

it('lets an explicit variable win', () => {
	expect(
		readVar('PUBLIC_WEB_ORIGIN', {
			...vercel,
			VERCEL_ENV: 'production',
			PUBLIC_WEB_ORIGIN: 'https://mine.example',
		}),
	).toBe('https://mine.example');
});

it('fills the web build variables and names a missing sign-in provider', () => {
	const env: NodeJS.ProcessEnv = { ...vercel, VERCEL_ENV: 'preview' };
	applyWebBuildEnv(env);
	expect(env).toMatchObject({
		PUBLIC_API_BASE_URL: '/api',
		PUBLIC_BUILD_TARGET: 'vercel',
		PUBLIC_CLERK_PUBLISHABLE_KEY: '',
	});
	expect(() => applyWebBuildEnv({ ...vercel, VERCEL_ENV: 'production' })).toThrow(
		'PUBLIC_AUTH_PROVIDER',
	);
	expect(() =>
		applyWebBuildEnv({ ...vercel, VERCEL_ENV: 'production', PUBLIC_AUTH_PROVIDER: 'clerk' }),
	).toThrow('PUBLIC_CLERK_PUBLISHABLE_KEY');
});
