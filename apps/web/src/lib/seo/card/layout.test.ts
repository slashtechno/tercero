import { expect, it } from 'vitest';
import { pixelOf, tilesOf, viewOf } from './layout.ts';

const picture = { width: 1200, height: 630 };
const box = { left: 600, top: 100, width: 500, height: 400 };

it('fits the places in their part of the picture and covers all of it with tiles', () => {
	const north = { lat: 44.05, lng: -88.55 };
	const south = { lat: 43.99, lng: -88.54 };
	const view = viewOf([north, south], box);
	expect(pixelOf(north, view).y).toBeCloseTo(100);
	expect(pixelOf(south, view).y).toBeCloseTo(500);
	const tiles = tilesOf(view, picture, 14);
	expect(Math.min(...tiles.map((t) => t.left))).toBeLessThanOrEqual(0);
	expect(Math.min(...tiles.map((t) => t.top))).toBeLessThanOrEqual(0);
	expect(Math.max(...tiles.map((t) => t.left + t.size))).toBeGreaterThanOrEqual(picture.width);
	expect(Math.max(...tiles.map((t) => t.top + t.size))).toBeGreaterThanOrEqual(picture.height);
	// One place has no spread to fit: it goes in the middle of the box.
	const alone = pixelOf(north, viewOf([north], box));
	expect(alone.x).toBeCloseTo(850);
	expect(alone.y).toBeCloseTo(300);
});
