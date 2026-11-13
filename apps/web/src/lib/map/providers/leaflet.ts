// Leaflet implementation of the map seam. Only this file may import `leaflet`.
import type * as Leaflet from 'leaflet';
import * as pub from '$env/static/public';
import type { LatLng, MapMarker, MapProvider } from '../types.ts';

// The tile server is configuration. The variables are optional, so they are read through a namespace import:
// a missing one is `undefined`, not a build error. The default server allows light use only.
const env = pub as Record<string, string | undefined>;
const tiles = {
	url: env.PUBLIC_MAP_TILE_URL || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
	attribution:
		env.PUBLIC_MAP_ATTRIBUTION ||
		'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
};

/** Leaflet touches `window` at import time, so it loads lazily and only in the browser. */
async function loadLeaflet(): Promise<typeof Leaflet> {
	const L = await import('leaflet');
	await import('leaflet/dist/leaflet.css');
	return L.default ?? L;
}

export const leafletMap: MapProvider = async (el, options) => {
	const L = await loadLeaflet();
	const map = L.map(el, { zoomControl: options.zoomControl ?? true }).setView(
		[options.center.lat, options.center.lng],
		options.zoom,
	);
	L.tileLayer(tiles.url, { attribution: tiles.attribution }).addTo(map);
	const markers = L.layerGroup().addTo(map);
	let pin: Leaflet.Marker | undefined;
	let picked: (at: LatLng) => void = () => {};
	const at = (p: Leaflet.LatLng): LatLng => ({ lat: p.lat, lng: p.lng });

	// A styled div instead of Leaflet's default PNG marker, whose image path breaks in bundled builds.
	const dot = L.divIcon({
		className: '',
		html: '<span class="block size-4 rounded-full border-2 border-white bg-brand shadow"></span>',
		iconSize: [16, 16],
	});

	map.on('click', (e) => {
		pin?.setLatLng(e.latlng);
		if (pin) picked(at(e.latlng));
	});

	return {
		setMarkers(list: MapMarker[]) {
			markers.clearLayers();
			for (const m of list) {
				const marker = L.marker([m.at.lat, m.at.lng], { icon: dot, title: m.title });
				if (m.popup) marker.bindPopup(m.popup);
				marker.addTo(markers);
			}
			if (list.length)
				map.fitBounds(L.latLngBounds(list.map((m) => [m.at.lat, m.at.lng])), {
					padding: [24, 24],
					maxZoom: 16,
				});
		},
		setPin(p) {
			if (pin) return void pin.setLatLng([p.lat, p.lng]);
			pin = L.marker([p.lat, p.lng], {
				draggable: true,
				icon: L.divIcon({ className: 'pin', html: '📍', iconSize: [24, 24] }),
			}).addTo(map);
			pin.on('dragend', () => pin && picked(at(pin.getLatLng())));
		},
		onPick(callback) {
			picked = callback;
		},
		setCenter(p, zoom) {
			map.setView([p.lat, p.lng], zoom ?? map.getZoom());
		},
		destroy() {
			map.remove();
		},
	};
};
