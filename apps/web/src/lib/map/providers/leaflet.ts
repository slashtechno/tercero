// Leaflet implementation of the map seam. Only this file may import `leaflet`.
import type * as Leaflet from 'leaflet';
import { optionalPublic } from '$lib/optional-public.ts';
import type { LatLng, MapMarker, MapProvider, MapSight } from '../types.ts';

// The tile server is configuration. The default server allows light use only.
const tiles = {
	url: optionalPublic('PUBLIC_MAP_TILE_URL') ?? 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
	attribution:
		optionalPublic('PUBLIC_MAP_ATTRIBUTION') ??
		'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
};

/** Leaflet touches `window` at import time, so it loads lazily and only in the browser. */
async function loadLeaflet(): Promise<typeof Leaflet> {
	const module = await import('leaflet');
	const L = module.default ?? module;
	await import('leaflet/dist/leaflet.css');
	// The cluster plugin looks for a global `L` when it loads.
	(window as unknown as { L: typeof Leaflet }).L = L;
	await import('leaflet.markercluster');
	await import('leaflet.markercluster/dist/MarkerCluster.css');
	return L;
}

export const leafletMap: MapProvider = async (el, options) => {
	const L = await loadLeaflet();
	const map = L.map(el, { zoomControl: options.zoomControl ?? true }).setView(
		[options.center.lat, options.center.lng],
		options.zoom,
	);
	map.attributionControl.setPrefix(false);
	L.tileLayer(tiles.url, { attribution: tiles.attribution }).addTo(map);
	const markers = L.markerClusterGroup({
		showCoverageOnHover: false,
		// Pins merge only when they would sit on each other.
		maxClusterRadius: 28,
		disableClusteringAtZoom: 16,
		iconCreateFunction: (cluster) =>
			L.divIcon({
				className: '',
				html: `<span class="flex size-9 items-center justify-center rounded-full border-2 border-surface bg-ink text-sm font-semibold text-canvas shadow-md">${cluster.getChildCount()}</span>`,
				iconSize: [36, 36],
			}),
	}).addTo(map);
	// A map that starts hidden (or whose box changes size) would draw grey tiles, so it re-measures itself.
	// A fit asked for while the box has no size would zoom to the world, so it waits until the box appears.
	const hasSize = () => map.getSize().x > 0 && map.getSize().y > 0;
	let waitingFit: (() => void) | null = null;
	const resize = new ResizeObserver(() => {
		map.invalidateSize();
		if (waitingFit && hasSize()) {
			const run = waitingFit;
			waitingFit = null;
			run();
		}
	});
	resize.observe(el);
	let you: Leaflet.Marker | undefined;
	let pin: Leaflet.Marker | undefined;
	let circle: Leaflet.Circle | undefined;
	let picked: (at: LatLng) => void = () => {};
	const at = (p: Leaflet.LatLng): LatLng => ({ lat: p.lat, lng: p.lng });

	let tapped: () => void = () => {};
	let moved: (view: MapSight, byPerson: boolean) => void = () => {};
	// Leaflet reports every move the same way, so this remembers who touched the map last: the person, or our own code.
	let byPerson = false;
	for (const input of ['pointerdown', 'wheel', 'keydown'])
		el.addEventListener(input, () => (byPerson = true), { capture: true, passive: true });
	const report = () => {
		const b = map.getBounds();
		const bounds = {
			south: b.getSouth(),
			west: b.getWest(),
			north: b.getNorth(),
			east: b.getEast(),
		};
		moved({ ...at(map.getCenter()), zoom: map.getZoom(), bounds }, byPerson);
	};
	map.on('moveend', report);

	map.on('click', (e) => {
		pin?.setLatLng(e.latlng);
		circle?.setLatLng(e.latlng);
		if (pin) picked(at(e.latlng));
		tapped();
	});

	return {
		setMarkers(list: MapMarker[]) {
			markers.clearLayers();
			markers.addLayers(
				list.map((m) => {
					// A div icon instead of Leaflet's default PNG marker, whose image path breaks in bundled builds.
					const icon = L.divIcon({ className: '', html: m.element, iconSize: [m.size, m.size] });
					return L.marker([m.at.lat, m.at.lng], { icon, title: m.title }).on('click', m.onSelect);
				}),
			);
		},
		show(b, top, animate = true) {
			const run = () => {
				byPerson = false;
				map.fitBounds(
					[
						[b.south, b.west],
						[b.north, b.east],
					],
					{
						paddingTopLeft: [24, 24 + top()],
						paddingBottomRight: [24, 24],
						maxZoom: 16,
						animate,
					},
				);
			};
			waitingFit = null;
			if (hasSize()) run();
			else waitingFit = run;
		},
		setPin(p) {
			if (pin) {
				pin.setLatLng([p.lat, p.lng]);
				circle?.setLatLng([p.lat, p.lng]);
				return;
			}
			pin = L.marker([p.lat, p.lng], {
				draggable: true,
				// A ring with a dot: the middle of the ring is the exact point that will be saved.
				icon: L.divIcon({
					className: '',
					html: '<span class="flex size-9 items-center justify-center rounded-full border-4 border-brand bg-white/70 shadow-lg"><span class="size-2 rounded-full bg-brand"></span></span>',
					iconSize: [36, 36],
					iconAnchor: [18, 18],
				}),
			}).addTo(map);
			pin.on('dragend', () => pin && picked(at(pin.getLatLng())));
			pin.on('drag', () => circle?.setLatLng(pin?.getLatLng() ?? p));
		},
		onPick(callback) {
			picked = callback;
		},
		onTap(callback) {
			tapped = callback;
		},
		onMove(callback) {
			moved = callback;
			report();
		},
		setCircle(radiusKm) {
			circle?.remove();
			circle = undefined;
			if (radiusKm == null || !pin) return;
			circle = L.circle(pin.getLatLng(), {
				radius: radiusKm * 1000,
				weight: 2,
				fillOpacity: 0.08,
			}).addTo(map);
		},
		setYou(p) {
			you?.remove();
			you = undefined;
			if (!p) return;
			you = L.marker([p.lat, p.lng], {
				// Not interactive, and above the place markers, so a place under it stays tappable through the halo.
				icon: L.divIcon({
					className: '',
					html: '<span class="block size-4 rounded-full border-2 border-white bg-you shadow ring-8 ring-you/25"></span>',
					iconSize: [16, 16],
				}),
				interactive: false,
				keyboard: false,
				zIndexOffset: 1000,
			}).addTo(map);
		},
		setCenter(p, zoom, animate = true) {
			byPerson = false;
			map.setView([p.lat, p.lng], zoom ?? map.getZoom(), { animate });
		},
		showMove(from, to) {
			const [a, b]: [Leaflet.LatLngTuple, Leaflet.LatLngTuple] = [
				[from.lat, from.lng],
				[to.lat, to.lng],
			];
			L.polyline([a, b], { className: 'map-move', weight: 2, dashArray: '4 5' }).addTo(map);
			L.circleMarker(a, {
				radius: 7,
				className: 'map-move',
				weight: 2,
				fillColor: '#fff',
				fillOpacity: 1,
			}).addTo(map);
			map.fitBounds(L.latLngBounds(a, b), { padding: [36, 36], maxZoom: 17, animate: false });
		},
		reveal(p, cover) {
			byPerson = false;
			map.panInside([p.lat, p.lng], {
				paddingTopLeft: [32, 32 + cover.top],
				paddingBottomRight: [32, 32 + cover.bottom],
			});
		},
		destroy() {
			resize.disconnect();
			markers.clearLayers();
			map.remove();
		},
	};
};
