import { AwsClient } from 'aws4fetch';
import type { StorageProvider } from '../provider.ts';

type Options = {
	endpoint: string;
	region: string;
	bucket: string;
	accessKeyId: string;
	secretAccessKey: string;
	publicBaseUrl: string;
};

/** Any S3-compatible store: Cloudflare R2, MinIO, AWS S3, Backblaze B2. Path-style URLs. */
export function s3StorageProvider(opts: Options): StorageProvider {
	const aws = new AwsClient({
		accessKeyId: opts.accessKeyId,
		secretAccessKey: opts.secretAccessKey,
		region: opts.region,
		service: 's3',
	});
	const objectUrl = (key: string) => `${opts.endpoint.replace(/\/$/, '')}/${opts.bucket}/${key}`;
	return {
		name: 's3',
		async put(key, body, contentType) {
			const res = await aws.fetch(objectUrl(key), {
				method: 'PUT',
				body: body as BodyInit,
				headers: { 'content-type': contentType, 'content-length': String(body.byteLength) },
			});
			if (!res.ok) throw new Error(`S3 put failed: ${res.status} ${await res.text()}`);
			return { key, url: this.publicUrl(key) };
		},
		async delete(key) {
			const res = await aws.fetch(objectUrl(key), { method: 'DELETE' });
			if (!res.ok && res.status !== 404) throw new Error(`S3 delete failed: ${res.status}`);
		},
		publicUrl(key) {
			return `${opts.publicBaseUrl.replace(/\/$/, '')}/${key}`;
		},
	};
}
