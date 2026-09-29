/**
 * The storage seam. Uploads always pass through the API (multipart, client-resized ≤ 3 MB),
 * so every backend shares one client code path and no presigned-URL logic leaks to the web app.
 */
export type StoredObject = { key: string; url: string };

export interface StorageProvider {
	readonly name: string;
	put(key: string, body: Uint8Array, contentType: string): Promise<StoredObject>;
	delete(key: string): Promise<void>;
	publicUrl(key: string): string;
	/** Only the local provider serves files itself; others return null (CDN/public bucket). */
	serve?(key: string): Promise<Response | null>;
}
