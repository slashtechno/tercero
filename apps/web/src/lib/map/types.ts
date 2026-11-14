/**
 * The map seam. Components talk to `MapView` and never import a map library.
 * To change the library, add a file in `providers/` that returns a `MapView`, then change `createMap` in `index.ts`.
 */
export type LatLng = { lat: number; lng: number };

export type MapMarker = {
	at: LatLng;
	title: string;
	/** Shown when the marker is tapped. A DOM node built with `textContent`, because titles are user-submitted. */
	popup?: HTMLElement;
};

export type MapOptions = { center: LatLng; zoom: number; zoomControl?: boolean };

export interface MapView {
	/** Replace all markers, then zoom to show them. */
	setMarkers(markers: MapMarker[]): void;
	/** Show one draggable pin. A tap on the map moves it too. */
	setPin(at: LatLng): void;
	/** Called when the person moves the pin, by drag or by a tap on the map. */
	onPick(callback: (at: LatLng) => void): void;
	setCenter(at: LatLng, zoom?: number): void;
	/** Draw a circle of this radius (km) around the pin, or remove it with null. Shows what an area covers. */
	setCircle(radiusKm: number | null): void;
	destroy(): void;
}

export type MapProvider = (el: HTMLElement, options: MapOptions) => Promise<MapView>;
