import type { Bounds, LatLng } from '@tercero/shared';

/**
 * The map seam. Components talk to `MapView` and never import a map library.
 * To change the library, add a file in `providers/` that returns a `MapView`, then change `createMap` in `index.ts`.
 */
export type { Bounds, LatLng };

export type MapMarker = {
	at: LatLng;
	title: string;
	/** What the marker looks like: a DOM node the caller builds (the map library only places it). */
	element: HTMLElement;
	/** Size of `element` in pixels. Its centre sits on the point. */
	size: number;
	onSelect: () => void;
};

/** Where the map is looking: the centre point and the zoom level. */
export type Viewport = LatLng & { zoom: number };

/** What the map shows right now. */
export type MapSight = Viewport & { bounds: Bounds };

export type MapOptions = { center: LatLng; zoom: number; zoomControl?: boolean };

export interface MapView {
	/** Replace all markers. Close ones merge into a numbered cluster. The map does not move. */
	setMarkers(markers: MapMarker[]): void;
	/** Called at once, then after every pan, zoom or resize. `byPerson`: they moved it, not `show`, `setCenter` or `reveal`. */
	onMove(callback: (view: MapSight, byPerson: boolean) => void): void;
	/**
	 * Zoom to show this box, clear of the `top()` pixels that controls floating over the map cover. `top` is read when
	 * the zoom runs, which waits while the map has no size.
	 */
	show(bounds: Bounds, top: () => number, animate?: boolean): void;
	/** Show one draggable pin. A tap on the map moves it too. */
	setPin(at: LatLng): void;
	/** Called when the person moves the pin, by drag or by a tap on the map. */
	onPick(callback: (at: LatLng) => void): void;
	/** Called when the person taps empty map (not a marker). */
	onTap(callback: () => void): void;
	setCenter(at: LatLng, zoom?: number, animate?: boolean): void;
	/** Slide the map just enough to show this point, if it is off screen or under controls. `cover` is their height in pixels. */
	reveal(at: LatLng, cover: { top: number; bottom: number }): void;
	/** Draw where a pin was, with a line to where it is now, and zoom to show both. */
	showMove(from: LatLng, to: LatLng): void;
	/** Show the person's own position ("you are here"), or remove it with null. Looks different from a place marker. */
	setYou(at: LatLng | null): void;
	/** Draw a circle of this radius (km) around the pin, or remove it with null. Shows what an area covers. */
	setCircle(radiusKm: number | null): void;
	destroy(): void;
}

export type MapProvider = (el: HTMLElement, options: MapOptions) => Promise<MapView>;
