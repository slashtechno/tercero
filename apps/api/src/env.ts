import { readVar } from '@tercero/config';

/** API-level settings. Provider-specific variables are read by their factories (packages/auth, storage). */
export const env = {
	NODE_ENV: readVar('NODE_ENV') ?? 'development',
	API_PORT: Number(readVar('API_PORT')),
	AUTH_PROVIDER: readVar('AUTH_PROVIDER') ?? 'dev',
	STORAGE_PROVIDER: readVar('STORAGE_PROVIDER') ?? 'local',
};
export const corsOrigins = (readVar('API_CORS_ORIGINS') ?? '')
	.split(',')
	.map((s) => s.trim())
	.filter(Boolean);
