import type { StorageProvider } from './provider.ts';
import { localStorageProvider } from './providers/local.ts';
import { s3StorageProvider } from './providers/s3.ts';
import { vercelBlobStorageProvider } from './providers/vercel-blob.ts';

export function createStorageProvider(env: NodeJS.ProcessEnv = process.env): StorageProvider {
	const name = env.STORAGE_PROVIDER ?? 'local';
	switch (name) {
		case 'local':
			return localStorageProvider({
				dir: env.STORAGE_LOCAL_DIR ?? './data/uploads',
				publicBaseUrl: `${env.API_PUBLIC_URL ?? `http://localhost:${env.API_PORT ?? 8787}`}/public/files`,
			});
		case 's3':
			return s3StorageProvider({
				endpoint: required(env, 'S3_ENDPOINT'),
				region: env.S3_REGION ?? 'auto',
				bucket: required(env, 'S3_BUCKET'),
				accessKeyId: required(env, 'S3_ACCESS_KEY_ID'),
				secretAccessKey: required(env, 'S3_SECRET_ACCESS_KEY'),
				publicBaseUrl: required(env, 'S3_PUBLIC_BASE_URL'),
			});
		case 'vercel-blob':
			return vercelBlobStorageProvider({ token: required(env, 'BLOB_READ_WRITE_TOKEN') });
		default:
			throw new Error(`Unknown STORAGE_PROVIDER "${name}"`);
	}
}

function required(env: NodeJS.ProcessEnv, key: string): string {
	const v = env[key];
	if (!v) throw new Error(`${key} is required for STORAGE_PROVIDER=${env.STORAGE_PROVIDER}`);
	return v;
}
