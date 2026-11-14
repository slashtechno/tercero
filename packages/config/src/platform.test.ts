import { expect, it } from 'vitest';
import { applyWebBuildEnv, platformDefaults, readVar, requireVar } from './index.ts';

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

it('takes the web build target and sign-in provider from their API names, and refuses a mismatch', () => {
	const env: NodeJS.ProcessEnv = { BUILD_TARGET: 'capacitor', AUTH_PROVIDER: 'clerk' };
	applyWebBuildEnv(env);
	expect(env).toMatchObject({ PUBLIC_BUILD_TARGET: 'capacitor', PUBLIC_AUTH_PROVIDER: 'clerk' });
	expect(() => applyWebBuildEnv({ AUTH_PROVIDER: 'clerk', PUBLIC_AUTH_PROVIDER: 'dev' })).toThrow(
		'must match',
	);
});

it('names the condition from the spec when a required variable is missing', () => {
	expect(() => requireVar('S3_BUCKET', {})).toThrow('when STORAGE_PROVIDER=s3');
});
