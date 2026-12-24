// OpenFreeMap implementation of the map shapes seam: free vector tiles without a key. Only this file knows their format
// (https://openmaptiles.org/schema).
import { VectorTile, type VectorTileFeature } from '@mapbox/vector-tile';
import { brand } from '@tercero/shared';
import { PbfReader } from 'pbf';
import type { ShapeKind, ShapeSource, TileShapes } from '../shapes.ts';

const get = async (url: string) => {
	const res = await fetch(url, {
		headers: { 'user-agent': brand.name },
		signal: AbortSignal.timeout(5_000),
	});
	if (!res.ok) throw new Error(`${url} answered ${res.status}`);
	return res;
};

const greenCover = ['wood', 'grass', 'wetland'];
const bigRoads = ['motorway', 'trunk', 'primary', 'secondary'];
const smallRoads = ['tertiary', 'minor'];

function kindOf(layer: string, { type, properties }: VectorTileFeature): ShapeKind | undefined {
	const kind = String(properties.class);
	const isArea = type === 3;
	if (layer === 'water') return 'water';
	if (layer === 'park' && isArea) return 'green';
	if (layer === 'landcover' && greenCover.includes(kind)) return 'green';
	if (layer !== 'transportation' || isArea) return undefined;
	if (bigRoads.includes(kind)) return 'road';
	return smallRoads.includes(kind) ? 'street' : undefined;
}

/** SVG path data: one line per ring or road. Areas are filled, so they need no closing. */
const pathOf = (feature: VectorTileFeature) =>
	feature
		.loadGeometry()
		.map((line) => `M${line.map((p) => `${p.x} ${p.y}`).join('L')}`)
		.join('');

function shapesOf(tile: VectorTile): TileShapes {
	const shapes: TileShapes = { green: '', water: '', street: '', road: '' };
	for (const [name, layer] of Object.entries(tile.layers)) {
		for (let i = 0; i < layer.length; i++) {
			const feature = layer.feature(i);
			const kind = kindOf(name, feature);
			if (kind) shapes[kind] += pathOf(feature);
		}
	}
	return shapes;
}

export const openFreeMapShapes: ShapeSource = {
	maxZoom: 14,
	credit: 'OpenFreeMap © OpenMapTiles Data from OpenStreetMap',
	async tiles(at) {
		// The address of the tiles changes with each weekly release of the map.
		const release = await (await get('https://tiles.openfreemap.org/planet')).json();
		const template: string = release.tiles[0];
		return Promise.all(
			at.map(async ({ z, x, y }) => {
				const url = template.replace('{z}', `${z}`).replace('{x}', `${x}`).replace('{y}', `${y}`);
				const bytes = await (await get(url)).arrayBuffer();
				return shapesOf(new VectorTile(new PbfReader(bytes)));
			}),
		);
	},
};
