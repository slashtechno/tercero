/**
 * The storage seam. Uploads always pass through the API (multipart, client-resized ≤ 3 MB),
 * so every backend shares one client code path and no presigned-URL logic leaks to the web app.
 */
export interface StorageProvider {
	readonly name: string;
	/** False only when photo storage is turned off. Callers check this, never the provider name. */
	readonly available: boolean;
	put(key: string, body: Uint8Array, contentType: string): Promise<void>;
	delete(key: string): Promise<void>;
	/** One page of the objects under `prefix`, in key order. `cursor` is whatever the previous page returned. */
	list(opts: {
		prefix: string;
		cursor?: string;
		limit: number;
	}): Promise<{ items: { key: string; bytes: number }[]; nextCursor: string | null }>;
	/** Whether the object is there. Throws on anything but a clear yes/no (bad credentials must not look like "missing"). */
	exists(key: string): Promise<boolean>;
	publicUrl(key: string): string;
	/** Only the local provider serves files itself; others return null (CDN/public bucket). */
	serve?(key: string): Promise<Response | null>;
}
