// Turns ShareCard.svelte into a PNG: Svelte writes HTML, satori lays it out as SVG, resvg draws the SVG.
// The fonts and the WebAssembly file are part of our build. Only the map shapes come from another site.

import regular from '@fontsource/atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin-400-normal.woff?url';
import bold from '@fontsource/atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin-600-normal.woff?url';
import regularExt from '@fontsource/atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin-ext-400-normal.woff?url';
import boldExt from '@fontsource/atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin-ext-600-normal.woff?url';
import { initWasm, Resvg } from '@resvg/resvg-wasm';
import resvgWasm from '@resvg/resvg-wasm/index_bg.wasm?url';
import satori from 'satori';
import type { ComponentProps } from 'svelte';
import { render } from 'svelte/server';
import { read } from '$app/server';
import type { LatLng } from '$lib/map/index.ts';
import { mapShapes, type TileShapes } from '$lib/map/shapes.ts';
import { shareSize } from '../site.ts';
import { tilesOf, type View, viewOf } from './layout.ts';
import ShareCard from './ShareCard.svelte';
import { satoriNode } from './satori-node.ts';

const font = async (name: string, weight: 400 | 600, url: string) => ({
	name,
	weight,
	data: await read(url).arrayBuffer(),
});

async function load() {
	const fonts = await Promise.all([
		font('Atkinson', 400, regular),
		font('Atkinson', 600, bold),
		// Letters the first two lack, such as ł and ő.
		font('Atkinson Ext', 400, regularExt),
		font('Atkinson Ext', 600, boldExt),
	]);
	await initWasm(read(resvgWasm).arrayBuffer());
	return fonts;
}
/** Loaded once per server, on the first picture. */
let fonts: ReturnType<typeof load> | undefined;

type Card = Pick<ComponentProps<typeof ShareCard>, 'title' | 'subtitle' | 'pins' | 'selectedId'> & {
	/** What the map shows: every one of these points. */
	around: LatLng[];
};

/** The part of the picture that the words leave free. */
const mapBox = { left: 660, top: 90, width: 470, height: 440 };

/** The map under the pins. Without the map service the card still has its words and pins. */
async function loadTiles(view: View) {
	const at = tilesOf(view, shareSize, mapShapes.maxZoom);
	try {
		const shapes = await mapShapes.tiles(at);
		return at.map((tile, i) => ({ ...tile, shapes: shapes[i] as TileShapes }));
	} catch (err) {
		console.error('share card: no map', err);
		return [];
	}
}

async function draw({ around, ...card }: Card) {
	fonts ??= load();
	const view = viewOf(around, mapBox);
	const tiles = await loadTiles(view);
	const { body } = render(ShareCard, {
		props: { ...card, view, tiles, credit: mapShapes.credit },
	});
	const svg = await satori(satoriNode(body) as Parameters<typeof satori>[0], {
		...shareSize,
		fonts: await fonts,
	});
	return new Uint8Array(new Resvg(svg).render().asPng());
}

/** Answers with the card as a PNG, kept for a day. When it cannot be made, the link shows the logo instead. */
export async function cardResponse(card: () => Promise<Card>) {
	try {
		return new Response(await draw(await card()), {
			headers: {
				'content-type': 'image/png',
				'cache-control': 'public, s-maxage=86400, stale-while-revalidate=604800',
			},
		});
	} catch (err) {
		console.error('share card: showing the logo instead', err);
		return new Response(null, { status: 302, headers: { location: '/share.png' } });
	}
}
