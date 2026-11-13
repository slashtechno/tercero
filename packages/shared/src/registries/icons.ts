/**
 * Icon registry: name → SVG path data (24×24 viewBox, stroked). Registries (amenities, categories) and the
 * admin icon picker reference these names; `$ui/Icon.svelte` renders them. Add a path here when a new
 * registry entry or screen needs one. Category icons are validated against this list by the API.
 */
export const iconPaths = {
	filter: 'M3 5h18l-7 8v6l-4 2v-8L3 5z',
	mountain: 'M3 20l6-11 4 7 3-4 5 8H3z',
	bike: 'M5 18a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19 18a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM12 18l-2-6 4-3 2 9M10 6h3',
	car: 'M5 16l1.5-5a2 2 0 0 1 2-1.5h7a2 2 0 0 1 2 1.5L19 16M3 16h18v3H3zM7 19v2M17 19v2M7 13h.01M17 13h.01',
	music: 'M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
	wifi: 'M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0M12 19.5h.01M2 9a14 14 0 0 1 20 0',
	restroom:
		'M8 4a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm8 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM6 10h4l1 10M14 10h4l-1 10M12 2v20',
	plug: 'M9 2v6M15 2v6M6 8h12v4a6 6 0 0 1-12 0V8zM12 18v4',
	coins: 'M12 6a8 3 0 1 0 0 6 8 3 0 0 0 0-6zM4 9v6c0 1.7 3.6 3 8 3s8-1.3 8-3V9',
	volume: 'M4 9v6h4l5 4V5L8 9H4zM16 8a5 5 0 0 1 0 8M19 5a9 9 0 0 1 0 14',
	chair: 'M6 10V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v5M4 10h16v4H4zM6 14v7M18 14v7',
	sun: 'M12 3v2M12 19v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M3 12h2M19 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z',
	cup: 'M4 8h13v7a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V8zM17 10h2a2 2 0 0 1 0 4h-2M6 3v2M10 3v2M14 3v2',
	accessible: 'M12 4a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zM10 9h6l2 5M10 9v5a5 5 0 1 0 6 4.9',
	bus: 'M5 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM3 11h18M7 18v3M17 18v3M7 14h.01M17 14h.01',
	clock: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2',
	pin: 'M12 22s-7-6.5-7-12a7 7 0 0 1 14 0c0 5.5-7 12-7 12zM12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
	heart: 'M12 21s-7.5-4.6-9.5-9A5.5 5.5 0 0 1 12 6a5.5 5.5 0 0 1 9.5 6c-2 4.4-9.5 9-9.5 9z',
	map: 'M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14',
	list: 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',
	plus: 'M12 5v14M5 12h14',
	user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0',
	shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z',
	camera: 'M4 8h3l2-3h6l2 3h3v11H4zM12 17a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z',
	check: 'M5 13l4 4L19 7',
	x: 'M6 6l12 12M18 6L6 18',
	// actions & UI
	share:
		'M18 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM18 22a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM8.6 13.5l6.8 4M15.4 6.5l-6.8 4',
	directions: 'M12 2 2 12l10 10 10-10zM9 13v-2a2 2 0 0 1 2-2h4M13 7l2 2-2 2',
	locate: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v3M12 19v3M2 12h3M19 12h3',
	bell: 'M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.9 1.9 0 0 0 3.4 0',
	flag: 'M4 22V4M4 4h13l-2 4 2 4H4',
	'check-circle': 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM8 12l3 3 5-6',
	merge: 'M6 3v6a6 6 0 0 0 6 6h6M15 12l3 3-3 3M6 21v-6',
	download: 'M12 3v12M7 10l5 5 5-5M4 21h16',
	history: 'M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v5l3 2',
	trophy: 'M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4',
	activity: 'M3 12h4l3-8 4 16 3-8h4',
	'wifi-off':
		'M2 2l20 20M8.5 16a5 5 0 0 1 7 0M12 19.5h.01M5 12.5a10 10 0 0 1 4.2-2.3M16 10.3a10 10 0 0 1 3 2.2M2 9a14 14 0 0 1 4.3-2.8M11 5a14 14 0 0 1 11 4',
	external: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6',
	'chevron-left': 'M15 18l-6-6 6-6',
	'chevron-right': 'M9 18l6-6-6-6',
	settings:
		'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19 12a7 7 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7 7 0 0 0-2-1.2L14 3h-4l-.5 2.6a7 7 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6a7 7 0 0 0 0 2.4l-2 1.6 2 3.4 2.4-1a7 7 0 0 0 2 1.2L10 21h4l.5-2.6a7 7 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2z',
	// categories
	coffee:
		'M4 8h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V8zM17 10h2a2 2 0 0 1 0 4h-2M7 3c0 1 1 1 1 2M11 3c0 1 1 1 1 2',
	book: 'M4 4h6a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4zM20 4h-6a3 3 0 0 0-3 3v13a2 2 0 0 1 2-2h7z',
	tree: 'M12 3l5 7h-3l4 5h-5v6h-2v-6H6l4-5H7z',
	users:
		'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2 20a7 7 0 0 1 14 0M16 4a3.5 3.5 0 0 1 0 7M22 20a7 7 0 0 0-5-6.7',
	laptop: 'M4 5h16v10H4zM2 19h20',
	wrench: 'M14 4a5 5 0 0 0-4.6 6.9L3 17.3 6.7 21l6.4-6.4A5 5 0 0 0 20 10l-3 1-2-2 1-3z',
	dice: 'M4 4h16v16H4zM8 8h.01M16 8h.01M12 12h.01M8 16h.01M16 16h.01',
	bookmark: 'M6 3h12v18l-6-4-6 4z',
	landmark: 'M3 21h18M4 10h16M6 10v8M10 10v8M14 10v8M18 10v8M12 3 3 8h18z',
	ball: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',
	building: 'M4 21h16M6 21V5l6-2 6 2v16M10 9h.01M14 9h.01M10 13h.01M14 13h.01M10 21v-4h4v4',
	glass: 'M6 3h12l-1 8a5 5 0 0 1-10 0zM12 16v5M8 21h8',
} as const satisfies Record<string, string>;

export type IconName = keyof typeof iconPaths;
export const iconNames = Object.keys(iconPaths) as IconName[];
