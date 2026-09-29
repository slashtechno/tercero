import { readVar, requireVar } from '@tercero/config';
import type { StorageProvider } from './provider.ts';
import { localStorageProvider } from './providers/local.ts';
import { s3StorageProvider } from './providers/s3.ts';
import { vercelBlobStorageProvider } from './providers/vercel-blob.ts';

export function createStorageProvider(env: NodeJS.ProcessEnv = process.env): StorageProvider {
	const name = readVar('STORAGE_PROVIDER', env);
	switch (name) {
		case 'local':
			return localStorageProvider({
				dir: requireVar('STORAGE_LOCAL_DIR', undefined, env),
				publicBaseUrl: `${requireVar('API_PUBLIC_URL', undefined, env)}/public/files`,
			});
		case 's3': {
			const because = 'STORAGE_PROVIDER=s3';
			return s3StorageProvider({
				endpoint: requireVar('S3_ENDPOINT', because, env),
				region: requireVar('S3_REGION', because, env),
				bucket: requireVar('S3_BUCKET', because, env),
				accessKeyId: requireVar('S3_ACCESS_KEY_ID', because, env),
				secretAccessKey: requireVar('S3_SECRET_ACCESS_KEY', because, env),
				publicBaseUrl: requireVar('S3_PUBLIC_BASE_URL', because, env),
			});
		}
		case 'vercel-blob':
			return vercelBlobStorageProvider({
				token: requireVar('BLOB_READ_WRITE_TOKEN', 'STORAGE_PROVIDER=vercel-blob', env),
			});
		default:
			throw new Error(`Unknown STORAGE_PROVIDER "${name}"`);
	}
}
