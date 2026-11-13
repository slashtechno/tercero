// The one place that chooses the map library. Add a provider in ./providers and switch it here.
import { leafletMap } from './providers/leaflet.ts';
import type { MapProvider } from './types.ts';

export type { LatLng, MapMarker, MapOptions, MapView } from './types.ts';
export const createMap: MapProvider = leafletMap;
