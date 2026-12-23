import { brand } from '@tercero/shared';
import { goto, invalidateAll } from '$app/navigation';
import { navigating, page } from '$app/state';
import { signInHref } from './next.ts';
import { session } from './session.svelte.ts';

/**
 * The one way to ask for an account. A button calls `gated`, a whole page shows `SignInGate`; both lead to the sign-in
 * page, which says why, and both return to where the person was. Something new that needs an account: add its reason here.
 */
export const gateReasons = {
	save: { title: 'Sign in to save places', body: 'Find them again on any device.' },
	confirm: {
		title: 'Sign in to confirm this place',
		body: 'It tells others the details still hold.',
	},
	photo: { title: 'Sign in to add photos', body: 'A moderator checks them before they go public.' },
	suggest: {
		title: 'Sign in to contribute',
		body: 'You hear back when it has been reviewed.',
	},
	city: { title: 'Sign in to ask for a city', body: 'You get a message if it is added.' },
	account: {
		title: `Sign in to ${brand.name}`,
		body: 'Save places, add missing ones and correct details.',
	},
	staff: { title: 'Sign in to continue', body: 'This page is for moderators and admins.' },
} as const;
export type GateReason = keyof typeof gateReasons;

/** The reason in a sign-in link (`?for=`), or null for a plain sign-in. */
export function reasonIn(url: URL) {
	const reason = url.searchParams.get('for');
	return reason && Object.hasOwn(gateReasons, reason) ? gateReasons[reason as GateReason] : null;
}

/** The action to finish after sign-in. In this tab's storage, not in the URL: a link must never act for someone. */
const KEY = 'after-sign-in';
/** Someone who gave up on sign-in should not be surprised by it later. */
const EXPIRES_MS = 15 * 60_000;
const pendingKey = (reason: GateReason) => `${reason} ${page.url.pathname}`;

function takePending(reason: GateReason): boolean {
	const [key, at] = JSON.parse(sessionStorage.getItem(KEY) ?? '["", 0]') as [string, number];
	if (key !== pendingKey(reason)) return false;
	sessionStorage.removeItem(KEY);
	return Date.now() - at < EXPIRES_MS;
}

/**
 * Wraps an action that needs an account. Signed out, it leads to sign-in and runs the action on the way back. Call it
 * while a component starts up, and keep its button `disabled` while `session.status` is `loading`: before that, a tap
 * is lost or sends a member to sign in. The action can run on data loaded before sign-in, so it must set a state, not flip one.
 */
export function gated(reason: GateReason, action: () => Promise<void>): () => Promise<void> {
	$effect(() => {
		// Not while the page still changes: the refresh below would interrupt it.
		if (navigating.to || !session.signedIn || !takePending(reason)) return;
		action().then(() => invalidateAll());
	});
	return async () => {
		if (session.signedIn) return action();
		sessionStorage.setItem(KEY, JSON.stringify([pendingKey(reason), Date.now()]));
		await goto(signInHref(page.url, reason));
	};
}
