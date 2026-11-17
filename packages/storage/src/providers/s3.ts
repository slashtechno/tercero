import { AwsClient } from 'aws4fetch';
import { XMLParser } from 'fast-xml-parser';
import type { StorageProvider } from '../provider.ts';

type Options = {
	endpoint: string;
	region: string;
	bucket: string;
	accessKeyId: string;
	secretAccessKey: string;
	publicBaseUrl: string;
};

// Keep every value a string (an object key like "2026" must not become a number). Entities such as &amp; are decoded.
const xml = new XMLParser({
	parseTagValue: false,
	htmlEntities: true,
	isArray: (name) => name === 'Contents',
});

type ListResult = {
	ListBucketResult?: {
		IsTruncated?: string;
		NextContinuationToken?: string;
		Contents?: { Key?: string; Size?: string }[];
	};
};

/** Longest wait for one request to the store, in milliseconds. */
const REQUEST_TIMEOUT_MS = 8000;

/** Any S3-compatible store: Cloudflare R2, MinIO, AWS S3, Backblaze B2. Path-style URLs. */
export function s3StorageProvider(opts: Options): StorageProvider {
	const aws = new AwsClient({
		accessKeyId: opts.accessKeyId,
		secretAccessKey: opts.secretAccessKey,
		region: opts.region,
		service: 's3',
		// aws4fetch retries 5xx up to 10 times with growing delays (about a minute): too long for a request.
		retries: 3,
	});
	// Every request has a deadline. A store that does not answer (a self-hosted one that is off) must fail fast, so the caller
	// can answer 503 instead of waiting until the platform kills the request.
	const call = (url: string, init: RequestInit = {}) =>
		aws.fetch(url, { ...init, signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
	const objectUrl = (key: string) => `${opts.endpoint.replace(/\/$/, '')}/${opts.bucket}/${key}`;
	return {
		name: 's3',
		available: true,
		async put(key, body, contentType) {
			const res = await call(objectUrl(key), {
				method: 'PUT',
				body: body as BodyInit,
				headers: { 'content-type': contentType, 'content-length': String(body.byteLength) },
			});
			if (!res.ok) throw new Error(`S3 put failed: ${res.status} ${await res.text()}`);
		},
		async delete(key) {
			const res = await call(objectUrl(key), { method: 'DELETE' });
			if (!res.ok && res.status !== 404) throw new Error(`S3 delete failed: ${res.status}`);
		},
		async list({ prefix, cursor, limit }) {
			const url = new URL(`${opts.endpoint.replace(/\/$/, '')}/${opts.bucket}`);
			url.searchParams.set('list-type', '2');
			url.searchParams.set('prefix', prefix);
			url.searchParams.set('max-keys', String(limit));
			if (cursor) url.searchParams.set('continuation-token', cursor);
			const res = await call(url.toString());
			if (!res.ok) throw new Error(`S3 list failed: ${res.status}`);
			const list = (xml.parse(await res.text()) as ListResult).ListBucketResult;
			return {
				items: (list?.Contents ?? []).map((c) => ({
					key: c.Key ?? '',
					bytes: Number(c.Size) || 0,
				})),
				nextCursor: list?.IsTruncated === 'true' ? (list.NextContinuationToken ?? null) : null,
			};
		},
		async exists(key) {
			const res = await call(objectUrl(key), { method: 'HEAD' });
			if (res.ok) return true;
			if (res.status === 404) return false;
			throw new Error(`S3 head failed: ${res.status}`);
		},
		publicUrl(key) {
			return `${opts.publicBaseUrl.replace(/\/$/, '')}/${key}`;
		},
	};
}
