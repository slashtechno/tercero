import type { LatLng } from '$lib/map/index.ts';

/** Pixels of one map tile at a whole zoom level. */
const tilePx = 512;
/** Closer than this, a city with one or two places would show a few streets and nothing to recognise. */
const closest = 14;

type Box = { left: number; top: number; width: number; height: number };
/** Which part of the world the picture shows: the zoom, and the world position of its top left corner in pixels. */
export type View = { zoom: number; left: number; top: number };

/** Web Mercator, the projection of every web map. The world is a square from 0 to 1, north up. */
function project({ lat, lng }: LatLng) {
	const sin = Math.sin((lat * Math.PI) / 180);
	return { x: lng / 360 + 0.5, y: 0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI) };
}

const middle = (values: number[]) => (Math.min(...values) + Math.max(...values)) / 2;
const spread = (values: number[]) => Math.max(...values) - Math.min(...values);

/** The closest view that fits these points inside `box`, a part of the picture. Needs at least one point. */
export function viewOf(points: LatLng[], box: Box): View {
	const at = points.map(project);
	const xs = at.map((p) => p.x);
	const ys = at.map((p) => p.y);
	const fit = Math.min(box.width / spread(xs), box.height / spread(ys)) / tilePx;
	const zoom = Math.min(Math.log2(fit), closest);
	const world = tilePx * 2 ** zoom;
	return {
		zoom,
		left: middle(xs) * world - box.left - box.width / 2,
		top: middle(ys) * world - box.top - box.height / 2,
	};
}

/** Where a point is in the picture, in pixels from the top left. */
export function pixelOf(point: LatLng, view: View) {
	const { x, y } = project(point);
	const world = tilePx * 2 ** view.zoom;
	return { x: x * world - view.left, y: y * world - view.top };
}

/** The tiles that cover the picture, and where each one goes. `size` is the width of a tile in pixels. */
export function tilesOf(view: View, picture: { width: number; height: number }, maxZoom: number) {
	const z = Math.min(Math.floor(view.zoom), maxZoom);
	const size = tilePx * 2 ** (view.zoom - z);
	const tiles = [];
	for (let x = Math.floor(view.left / size); x * size < view.left + picture.width; x++)
		for (let y = Math.floor(view.top / size); y * size < view.top + picture.height; y++)
			tiles.push({ z, x, y, size, left: x * size - view.left, top: y * size - view.top });
	return tiles;
}
