import { brand } from '@tercero/shared/brand';

/**
 * Keeps the last successful response of public GET requests in localStorage, and serves it when the network
 * is down. Enough to reopen a community or place you looked at recently on a subway. Small on purpose:
 * at most MAX_ENTRIES responses of at most MAX_BYTES each, oldest evicted first. Browser only.
 */
const PREFIX = `${brand.slug}:cache:`;
const INDEX = `${brand.slug}:cache-index`;
const MAX_ENTRIES = 40;
/** 40 × 100 KB stays under the ~5 MB localStorage quota. */
const MAX_BYTES = 100_000;

function readIndex(): string[] {
	try {
		return JSON.parse(localStorage.getItem(INDEX) ?? '[]');
	} catch {
		return [];
	}
}

function remember(url: string, body: string) {
	if (body.length > MAX_BYTES) return;
	try {
		const index = readIndex().filter((u) => u !== url);
		index.push(url);
		while (index.length > MAX_ENTRIES) localStorage.removeItem(PREFIX + index.shift());
		// Index first: if the body doesn't fit, recall() just misses instead of the index drifting.
		localStorage.setItem(INDEX, JSON.stringify(index));
		localStorage.setItem(PREFIX + url, body);
	} catch {
		// Storage full or unavailable: caching is best effort.
	}
}

function recall(url: string): string | null {
	try {
		return localStorage.getItem(PREFIX + url);
	} catch {
		return null;
	}
}

/** Drops every cached response. Called on sign-out: place responses carry the user's `favorited` flag. */
export function clearOfflineCache() {
	try {
		for (const url of readIndex()) localStorage.removeItem(PREFIX + url);
		localStorage.removeItem(INDEX);
	} catch {
		// Storage unavailable: nothing was cached.
	}
}

/** Wraps fetch. Only same-API public GETs are cached; everything else passes straight through. */
export function withOfflineCache(inner: typeof fetch): typeof fetch {
	if (typeof window === 'undefined') return inner; // server-side rendering: no cache
	const wrapped = async (input: RequestInfo | URL, init?: RequestInit) => {
		const req = new Request(input, init);
		const { pathname: path, searchParams } = new URL(req.url);
		// Each move of the map asks for another area. Those answers must not push saved places out.
		const moving = searchParams.has('within') || searchParams.has('near');
		if (req.method !== 'GET' || !path.startsWith('/public/') || moving) return inner(input, init);
		try {
			const res = await inner(input, init);
			if (res.ok)
				res
					.clone()
					.text()
					.then((body) => remember(req.url, body));
			return res;
		} catch (err) {
			const body = recall(req.url);
			if (body === null) throw err;
			return new Response(body, {
				status: 200,
				headers: { 'content-type': 'application/json', [`x-${brand.slug}-offline`]: '1' },
			});
		}
	};
	return wrapped as typeof fetch;
}
