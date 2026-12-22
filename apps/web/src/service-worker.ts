/// <reference types="@sveltejs/kit" />
/// <reference no-default-lib="true"/>
/// <reference lib="esnext" />
/// <reference lib="webworker" />
/**
 * Web/PWA only (registration is off in the Capacitor build, whose files are already on the device).
 * - App shell (build output + static files): cache-first, replaced on each deploy.
 * - Pages: network-first, falling back to the last cached copy, so recently viewed pages open offline.
 *   Both caches are per deploy: a cached page only works with the JS/CSS of the build that rendered it.
 * API data offline is handled separately by $lib/api/offline-cache.ts, also when the API shares this origin.
 */
import { brand } from '@tercero/shared/brand';
import { build, files, version } from '$service-worker';

const sw = self as unknown as ServiceWorkerGlobalScope;
const SHELL = `shell-${version}`;
const PAGES = `pages-${version}`;
const shellFiles = new Set([...build, ...files]);

sw.addEventListener('install', (event) => {
	event.waitUntil(caches.open(SHELL).then((c) => c.addAll([...shellFiles])));
});

sw.addEventListener('activate', (event) => {
	event.waitUntil(
		caches
			.keys()
			.then((keys) =>
				Promise.all(keys.filter((k) => k !== SHELL && k !== PAGES).map((k) => caches.delete(k))),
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
				.catch(
					async () =>
						(url.pathname === '/' ? await lastCity() : undefined) ??
						(await caches.match(event.request)) ??
						offlinePage(),
				),
		);
	}
});

/** Online, the server sends `/` to the last city. Offline, this does: to the city page saved last. */
async function lastCity() {
	const saved = await (await caches.open(PAGES)).keys();
	const city = saved.findLast((page) => /^\/c\/[^/]+$/.test(new URL(page.url).pathname));
	return city && Response.redirect(city.url);
}

/** Shown for pages never opened online: better than the browser's own error screen. */
function offlinePage() {
	const html =
		'<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' +
		`<title>Offline · ${brand.name}</title><p style="font:16px system-ui;padding:2rem;color:#1c1b18">` +
		'You’re offline and this page isn’t saved yet. <a href="/">Open the home page</a></p>';
	return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8' } });
}
