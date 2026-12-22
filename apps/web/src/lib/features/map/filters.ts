import { isFact } from '@tercero/shared';
import type { FilterOptions } from '$lib/api/types.ts';

/** What the map screen keeps in the URL. */
export type MapFilters = {
	q: string;
	category: string;
	/** Keys of the facts a place must have. */
	has: string[];
	openNow: boolean;
	/** Phones show one at a time. */
	view: 'map' | 'list';
};

/** A category or fact that no longer exists (an old link) is ignored, so no filter hides results without showing. */
export function readFilters(url: URLSearchParams, offer: FilterOptions): MapFilters {
	const category = url.get('category') ?? '';
	return {
		q: url.get('q') ?? '',
		category: offer.categories.some((c) => c.slug === category) ? category : '',
		has: url.getAll('has').filter(isFact),
		openNow: url.get('openNow') === 'true',
		view: url.get('view') === 'list' ? 'list' : 'map',
	};
}

export function writeFilters(f: MapFilters): URLSearchParams {
	const url = new URLSearchParams();
	if (f.q) url.set('q', f.q);
	if (f.category) url.set('category', f.category);
	for (const key of f.has) url.append('has', key);
	if (f.openNow) url.set('openNow', 'true');
	if (f.view === 'list') url.set('view', 'list');
	return url;
}

/** The same filters as the API takes them. */
export const apiFilters = (f: MapFilters) => ({
	q: f.q || undefined,
	category: f.category || undefined,
	has: f.has,
	openNow: f.openNow ? ('true' as const) : undefined,
});
