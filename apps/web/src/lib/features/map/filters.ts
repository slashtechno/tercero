import { type CategorySlug, isFact } from '@tercero/shared';
import type { FilterOptions } from '$lib/api/types.ts';

/** Which places to show. Kept in the URL. */
export type MapFilters = {
	q: string;
	category: CategorySlug | '';
	/** Keys of the facts a place must have. */
	has: string[];
	openNow: boolean;
};
/** All that the city page keeps in the URL. */
export type CityState = MapFilters & {
	/** Phones show one at a time. */
	view: 'map' | 'list';
};

/** A category or fact that no longer exists (an old link) is ignored, so no filter hides results without showing. */
export function readFilters(url: URLSearchParams, offer: FilterOptions): MapFilters {
	const category = url.get('category') ?? '';
	return {
		q: url.get('q') ?? '',
		category: offer.categories.find((slug) => slug === category) ?? '',
		has: url.getAll('has').filter(isFact),
		openNow: url.get('openNow') === 'true',
	};
}

/** Apart from `readFilters`, so switching between list and map does not load the places again. */
export const readCityState = (url: URLSearchParams, offer: FilterOptions): CityState => ({
	...readFilters(url, offer),
	view: url.get('view') === 'list' ? 'list' : 'map',
});

export function writeCityState(f: CityState): URLSearchParams {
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
