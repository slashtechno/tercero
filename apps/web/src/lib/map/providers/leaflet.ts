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
	let circle: Leaflet.Circle | undefined;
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
		circle?.setLatLng(e.latlng);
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
		setCenter(p, zoom) {
			map.setView([p.lat, p.lng], zoom ?? map.getZoom());
		},
		destroy() {
			map.remove();
		},
	};
};
