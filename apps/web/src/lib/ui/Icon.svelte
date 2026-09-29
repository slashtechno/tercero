<script lang="ts">
// Tiny inline icon set keyed by registry names. Add a path here when a registry entry needs one.
let { name, class: cls = 'size-4' }: { name: string; class?: string } = $props();
const paths: Record<string, string> = {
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
};
</script>

<svg class={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
	<path d={paths[name] ?? paths.pin} />
</svg>
