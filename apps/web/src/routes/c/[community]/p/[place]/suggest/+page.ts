import { loadTaxonomy } from '$features/places/taxonomy.ts';
import { createApi } from '$lib/api/client.ts';

/** Needs the signed-in session, which only exists in the browser. */
export const ssr = false;

export const load = ({ fetch }) => loadTaxonomy(createApi(fetch));
