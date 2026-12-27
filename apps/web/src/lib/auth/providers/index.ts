/**
 * The ONE place that names the sign-in vendor on the web side. The layout and the sign-in pages render
 * `authUi.Root` and `authUi.Form` and know nothing else. To add a vendor: write a Root and a Form component in
 * this folder, then add one branch here. `Root` wraps the app and pushes state into `session`. `isLoadFailure` tells the
 * layout which unhandled errors mean that the vendor's script did not load.
 */
import { webAuthProvider } from '../config.ts';
import ClerkForm from './ClerkForm.svelte';
import ClerkRoot from './ClerkRoot.svelte';
import { isClerkLoadFailure } from './clerk-load-failure.ts';
import DevForm from './DevForm.svelte';
import DevRoot from './DevRoot.svelte';

export const authUi =
	webAuthProvider === 'clerk'
		? { Root: ClerkRoot, Form: ClerkForm, isLoadFailure: isClerkLoadFailure }
		: { Root: DevRoot, Form: DevForm, isLoadFailure: () => false };
