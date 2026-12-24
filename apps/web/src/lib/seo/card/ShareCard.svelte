<script lang="ts">
// The picture for a shared link: a title over a map with the city's places, drawn like the pins in the app.
// `render.ts` turns it into a PNG with satori, which reads inline styles only and needs `display:flex` on every box with children.
import { brand, categoryOf } from '@tercero/shared';
import type { LatLng } from '$lib/map/index.ts';
import { type TileShapes, tileSize } from '$lib/map/shapes.ts';
import { icons } from '$ui/icons.ts';
import { shareSize } from '../site.ts';
import { pixelOf, type View } from './layout.ts';

type Pin = LatLng & { id: string; categorySlug: string };
type Tile = { left: number; top: number; size: number; shapes: TileShapes };
type Props = {
	title: string;
	subtitle: string;
	pins: Pin[];
	selectedId?: string;
	view: View;
	/** Empty when the map service is down: the pins then show on plain green. */
	tiles: Tile[];
	credit: string;
};
const { title, subtitle, pins, selectedId, view, tiles, credit }: Props = $props();

const { width, height } = shareSize;
const spots = $derived(
	pins
		.map((pin) => ({
			...pixelOf(pin, view),
			...categoryOf(pin.categorySlug),
			selected: pin.id === selectedId,
		}))
		.filter((s) => s.x > 0 && s.x < width && s.y > 0 && s.y < height)
		// The selected pin goes last, so it is on top.
		.sort((a, b) => Number(a.selected) - Number(b.selected)),
);
const titleSize = $derived(title.length > 40 ? 48 : title.length > 22 ? 60 : 76);
</script>

<div style="display:flex;width:100%;height:100%;background:#1f4d40;color:#ffffff;font-family:Atkinson">
	<svg {width} {height} viewBox="0 0 {width} {height}" style="position:absolute;top:0;left:0">
		{#each tiles as { left, top, size, shapes }}
			{@const scale = size / tileSize}
			<g transform="translate({left} {top}) scale({scale})" fill="none" stroke-linejoin="round">
				<path d={shapes.green} fill="#2a6350" />
				<path d={shapes.water} fill="#143a45" />
				<path d={shapes.street} stroke="#3c705f" stroke-width={2 / scale} />
				<path d={shapes.road} stroke="#6b9a87" stroke-width={4 / scale} />
			</g>
		{/each}
		{#each spots as spot}
			{@const Glyph = icons[spot.icon]}
			{@const r = spot.selected ? 44 : 25}
			<g opacity={selectedId && !spot.selected ? 0.7 : 1}>
				<circle cx={spot.x} cy={spot.y} {r} fill={spot.color} stroke="#ffffff" stroke-width={spot.selected ? 6 : 3} />
				<!-- An icon is 24 units wide. -->
				<g transform="translate({spot.x - r / 2} {spot.y - r / 2}) scale({r / 24})"><Glyph /></g>
			</g>
		{/each}
	</svg>
	<!-- Darkens the map under the words. Satori draws positioned boxes over the others, so every layer here has a position. -->
	<div style="position:absolute;top:0;left:0;width:760px;height:{height}px;background:linear-gradient(to right, rgba(24,61,51,1) 0%, rgba(24,61,51,0.92) 55%, rgba(24,61,51,0) 100%)"></div>
	<div style="position:absolute;top:64px;bottom:64px;left:64px;width:540px;display:flex;flex-direction:column;justify-content:space-between">
		<div style="display:flex;align-items:center;font-size:36px;font-weight:600">
			<svg width="60" height="60" viewBox="190 230 644 644">
				<path d="M332 792V472a180 180 0 0 1 360 0v320" fill="none" stroke="#ffffff" stroke-width="84" />
				<circle cx="512" cy="560" r="62" fill="#f2c14e" />
				<path d="M252 792h520" stroke="#ffffff" stroke-width="84" stroke-linecap="round" />
			</svg>
			<span style="margin-left:12px">{brand.name}</span>
		</div>
		<div style="display:flex;flex-direction:column">
			<span style="font-size:{titleSize}px;font-weight:600;line-height:1.1">{title}</span>
			<span style="margin-top:20px;font-size:34px;color:#dcebe5">{subtitle}</span>
		</div>
	</div>
	{#if tiles.length}
		<span style="position:absolute;right:0;bottom:0;padding:5px 12px;font-size:18px;background:rgba(24,61,51,0.85)">{credit}</span>
	{/if}
</div>
