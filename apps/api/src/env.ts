import { type ConfigKey, corsOrigins as readCorsOrigins, readVar } from '@tercero/config';

/** API-level settings. Provider-specific variables are read by their factories (packages/auth, storage). */
export const env = {
	NODE_ENV: readVar('NODE_ENV') ?? 'development',
	API_PORT: Number(readVar('API_PORT')),
	AUTH_PROVIDER: readVar('AUTH_PROVIDER'),
	STORAGE_PROVIDER: readVar('STORAGE_PROVIDER'),
};
export const corsOrigins = readCorsOrigins();

/** Production must not run on the localhost defaults from spec.ts (links in emails, CORS, file URLs). */
if (env.NODE_ENV === 'production') {
	const isLocal = (key: ConfigKey) => /localhost|127\.0\.0\.1/.test(readVar(key) ?? '');
	const stale: string[] = [];
	if (isLocal('PUBLIC_WEB_ORIGIN')) stale.push('PUBLIC_WEB_ORIGIN');
	if (isLocal('API_CORS_ORIGINS')) stale.push('API_CORS_ORIGINS');
	// On Vercel the API shares the address of the site (http/api-url.ts).
	if (!process.env.VERCEL && isLocal('API_PUBLIC_URL')) stale.push('API_PUBLIC_URL');
	if (readVar('EMAIL_PROVIDER') !== 'log' && isLocal('EMAIL_FROM')) stale.push('EMAIL_FROM');
	// Vercel's disk is read-only and temporary, so `local` storage cannot keep photos there.
	if (env.STORAGE_PROVIDER === 'local' && process.env.VERCEL)
		throw new Error(
			'STORAGE_PROVIDER=local cannot keep files on Vercel; use s3, or unset it to turn photos off (docs/photos.md)',
		);
	// In production `ADMIN_EMAILS` is the only way to get a first admin (docs/decisions.md).
	if (!readVar('ADMIN_EMAILS')) stale.push('ADMIN_EMAILS');
	if (stale.length)
		throw new Error(
			`Production settings are missing or still on localhost: ${stale.join(', ')} (docs/configuration.md)`,
		);
}
