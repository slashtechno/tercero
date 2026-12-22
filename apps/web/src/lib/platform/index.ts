import { Capacitor } from '@capacitor/core';

/** Runtime platform, instead of sniffing user agents. */
export const platform = () => Capacitor.getPlatform() as 'web' | 'ios' | 'android';

export { currentPosition } from './geolocation.ts';
export { initNativeShell, matchStatusBar } from './native-shell.ts';
export { saveFile } from './save-file.ts';
export { share } from './share.ts';
