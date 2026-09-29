import { Capacitor } from '@capacitor/core';
import { PUBLIC_BUILD_TARGET } from '$env/static/public';

/** Runtime platform facts. Use these instead of sniffing user agents. */
export const isCapacitorBuild = PUBLIC_BUILD_TARGET === 'capacitor';
export const isNative = () => Capacitor.isNativePlatform();
export const platform = () => Capacitor.getPlatform() as 'web' | 'ios' | 'android';

export { currentPosition } from './geolocation.ts';
export { APP_SCHEME, initNativeShell } from './native-shell.ts';
export { saveFile } from './save-file.ts';
export { share } from './share.ts';
