// The one place that chooses the map library and the address-search service.
// Add a provider in ./providers and switch it here.
import type { Geocoder } from './geocode.ts';
import { leafletMap } from './providers/leaflet.ts';
import { nominatim } from './providers/nominatim.ts';
import type { MapProvider } from './types.ts';

export type { GeocodeResult, Geocoder } from './geocode.ts';
export type { LatLng, MapMarker, MapOptions, MapView, Viewport } from './types.ts';
export const createMap: MapProvider = leafletMap;
export const searchAddress: Geocoder = nominatim;
