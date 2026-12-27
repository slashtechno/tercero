/**
 * The dialog to ask for a city is open while the address has this parameter. So a link can open it, and it is open again
 * after sign-in. `/request-city` is the short address to share.
 */
export const REQUEST_PARAM = 'request-city';

/** `url` with the dialog open. */
export function requestHref(url: URL) {
	const query = new URLSearchParams(url.search);
	query.set(REQUEST_PARAM, 'open');
	return `${url.pathname}?${query}`;
}
