import { api, unwrap } from '$lib/api/client.ts';

/** All categories and tags, for the place form and for showing names. */
export async function loadTaxonomy(client = api) {
	const [categories, tags] = await Promise.all([
		unwrap(client.public.categories.$get()),
		unwrap(client.public.tags.$get()),
	]);
	return { categories, tags };
}
