import { loadPins } from '$features/map/load.ts';

// It opens where this browser last looked, which only the browser knows.
export const ssr = false;

export async function load({ fetch, url, parent }) {
	const { offer } = await parent();
	return await loadPins(fetch, url, offer);
}
