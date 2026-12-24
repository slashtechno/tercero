import { openFreeMapShapes } from './providers/openfreemap.ts';

/**
 * The seam for maps the server draws itself (link previews). It is apart from `index.ts`, so browsers never load it.
 * To change the service, add a file in `providers/` that exports a `ShapeSource`, then change `mapShapes`.
 */
export type ShapeKind = 'green' | 'water' | 'street' | 'road';

/** One map tile as SVG path data per kind, in a square of `tileSize` units. */
export type TileShapes = Record<ShapeKind, string>;
export const tileSize = 4096;

export interface ShapeSource {
	maxZoom: number;
	/** The credit the licence asks for, as plain text. It must be readable in the picture. */
	credit: string;
	/** The tiles at these addresses, in the same order. Throws when unreachable. */
	tiles(at: { z: number; x: number; y: number }[]): Promise<TileShapes[]>;
}

export const mapShapes: ShapeSource = openFreeMapShapes;
