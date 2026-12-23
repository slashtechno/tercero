import type { IconName } from '@tercero/shared';

/** `hint` is for what differs between versions of a browser, so the step itself stays true after an update. */
export type InstallStep = { icon: IconName; text: string; hint?: string };

/** How to install the site in a browser that can but has no dialog for it. Empty when we know of no way. */
export function installSteps(agent: string, touch: boolean): InstallStep[] {
	// An iPad says it is a Mac; only the touch screen gives it away.
	if (/iPhone|iPad/.test(agent) || (/Macintosh/.test(agent) && touch)) {
		// Always starts with Safari: some other browsers on an iPhone call themselves Safari, so we cannot tell.
		return [
			{
				icon: 'external',
				text: 'Open this page in Safari',
				hint: 'Other browsers may not install it.',
			},
			{ icon: 'share-ios', text: 'Tap the menu beside the address, then Share' },
			{
				icon: 'square-plus',
				text: 'Tap Add to Home Screen',
				hint: 'Scroll down or tap View More to find it.',
			},
			{ icon: 'check', text: 'Tap Add' },
		];
	}
	if (/Macintosh.*Version\/.*Safari/.test(agent))
		return [
			{ icon: 'list', text: 'Open the File menu', hint: 'It is at the top of the screen.' },
			{ icon: 'square-plus', text: 'Choose Add to Dock' },
			{ icon: 'check', text: 'Click Add' },
		];
	if (/Android.*Firefox/.test(agent))
		return [
			{ icon: 'list', text: 'Open the browser menu', hint: 'It is beside the address.' },
			{ icon: 'square-plus', text: 'Tap Add app to Home screen' },
			{ icon: 'check', text: 'Tap Add' },
		];
	return [];
}
