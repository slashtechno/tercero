/** What to tap in a browser that can install but has no dialog for it, or null when we know of no way. */
export function installSteps(agent: string, touch: boolean): string[] | null {
	// An iPad says it is a Mac; only the touch screen gives it away. Every browser on iOS has the same Share menu.
	if (/iPhone|iPad/.test(agent) || (/Macintosh/.test(agent) && touch))
		return ['Tap Share. It may be behind the ••• button.', 'Tap Add to Home Screen.', 'Tap Add.'];
	if (/Macintosh.*Version\/.*Safari/.test(agent))
		return ['Open the File menu.', 'Choose Add to Dock.', 'Click Add.'];
	if (/Android.*Firefox/.test(agent))
		return ['Open the ⋮ menu.', 'Tap Add app to Home screen.', 'Tap Add.'];
	return null;
}
