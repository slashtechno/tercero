// The one place that chooses the map library and the address-search service.
// Add a provider in ./providers and switch it here.
import { leafletMap } from './providers/leaflet.ts';
import { nominatim } from './providers/nominatim.ts';
import type { MapProvider } from './types.ts';

export type { GeocodeResult, Geocoder } from './geocode.ts';
export type {
	Bounds,
	LatLng,
	MapMarker,
	MapOptions,
	MapSight,
	MapView,
	Viewport,
} from './types.ts';
export const createMap: MapProvider = leafletMap;
export const { search: searchAddress, searchCity, addressAt } = nominatim;
