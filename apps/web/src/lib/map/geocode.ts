/**
 * The address-search seam. Components call `searchAddress`, `searchCity` and `addressAt` and never name a vendor.
 * To change the service, add a file in `providers/` that exports a `Geocoder`, then change `index.ts`.
 */
export type GeocodeResult = {
	/** The name of the business or building. Empty for a street, a plain address or a whole city. */
	name: string;
	/** The full text, to tell similar results apart. */
	label: string;
	/** Short, as people write it: "14 Witherspoon Street, Princeton". Empty for a match without a street (a whole city). */
	address: string;
	lat: number;
	lng: number;
};

export interface Geocoder {
	/** Up to five matches for a business name, address or city, only those around `near` when there are any. Throws when unreachable. */
	search(query: string, near?: { lat: number; lng: number }): Promise<GeocodeResult[]>;
	/** Up to five cities, towns or villages with this name. Throws when unreachable. */
	searchCity(query: string): Promise<GeocodeResult[]>;
	/** The short address nearest to a point, or null when there is no street there. Throws when unreachable. */
	addressAt(at: { lat: number; lng: number }): Promise<string | null>;
}
