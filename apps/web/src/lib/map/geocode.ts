/**
 * The address-search seam. Components call `searchAddress` and never name a vendor.
 * To change the service, add a file in `providers/` that returns a `Geocoder`, then change `searchAddress` in `index.ts`.
 */
export type GeocodeResult = { label: string; lat: number; lng: number };

/** Returns up to five matches for free text such as "Portland, Maine". Throws when the service is unreachable. */
export type Geocoder = (query: string) => Promise<GeocodeResult[]>;
