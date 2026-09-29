/// <reference types="@sveltejs/kit" />
/// <reference no-default-lib="true"/>
/// <reference lib="esnext" />
/// <reference lib="webworker" />
/**
 * Web/PWA only (registration is off in the Capacitor build, whose files are already on the device).
 * - App shell (build output + static files): cache-first, replaced on each deploy.
 * - Pages: network-first, falling back to the last cached copy, so recently viewed pages open offline.
 * API data offline is handled separately by $lib/api/offline-cache.ts (the API is another origin).
 */
import { build, files, version } from '$service-worker';

const sw = self as unknown as ServiceWorkerGlobalScope;
const SHELL = `shell-${version}`;
const PAGES = 'pages';
const shellFiles = new Set([...build, ...files]);

sw.addEventListener('install', (event) => {
	event.waitUntil(caches.open(SHELL).then((c) => c.addAll([...shellFiles])));
});

sw.addEventListener('activate', (event) => {
	event.waitUntil(
		caches
			.keys()
			.then((keys) =>
				Promise.all(
					keys.filter((k) => k.startsWith('shell-') && k !== SHELL).map((k) => caches.delete(k)),
				),
			),
	);
});

sw.addEventListener('fetch', (event) => {
	const url = new URL(event.request.url);
	if (event.request.method !== 'GET' || url.origin !== sw.location.origin) return;
	if (shellFiles.has(url.pathname)) {
		event.respondWith(caches.match(url.pathname).then((hit) => hit ?? fetch(event.request)));
		return;
	}
	if (event.request.mode === 'navigate') {
		event.respondWith(
			fetch(event.request)
				.then((res) => {
					if (res.ok) {
						const copy = res.clone();
						caches.open(PAGES).then((c) => c.put(event.request, copy));
					}
					return res;
				})
				.catch(async () => (await caches.match(event.request)) ?? Response.error()),
		);
	}
});
