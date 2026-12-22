/** Distance units a person can choose. Stored values (radius, distances from the API) are always kilometres. */
export const distanceUnits = ['metric', 'imperial'] as const;
export type DistanceUnits = (typeof distanceUnits)[number];

const KM_PER_MILE = 1.609344;

/** Regions that show miles on their road signs. Everyone else gets kilometres. */
const mileRegions = new Set(['US', 'GB', 'LR', 'MM']);

/** The default for someone who has not chosen: miles in the regions above, from a locale such as "en-US". */
export function defaultUnits(locale: string | undefined): DistanceUnits {
	const region = locale?.split('-')[1]?.toUpperCase();
	return region && mileRegions.has(region) ? 'imperial' : 'metric';
}

export const kmToUnit = (km: number, units: DistanceUnits) =>
	units === 'imperial' ? km / KM_PER_MILE : km;
export const unitToKm = (value: number, units: DistanceUnits) =>
	units === 'imperial' ? value * KM_PER_MILE : value;
export const longUnitName = (units: DistanceUnits) => (units === 'imperial' ? 'miles' : 'km');

/**
 * "350 m", "1.2 km", "800 ft", "0.4 mi". Short distances use the small unit, and long ones have no decimals. Uses Intl, so no library is needed.
 * `locale` only changes digits and separators.
 */
export function formatDistance(km: number, units: DistanceUnits, locale?: string): string {
	const fmt = (value: number, unit: string, digits: number) =>
		new Intl.NumberFormat(locale, {
			style: 'unit',
			unit,
			unitDisplay: 'short',
			maximumFractionDigits: digits,
		}).format(value);
	if (units === 'imperial') {
		const miles = km / KM_PER_MILE;
		return miles < 0.2
			? fmt(Math.round((miles * 5280) / 50) * 50, 'foot', 0)
			: fmt(miles, 'mile', miles < 100 ? 1 : 0);
	}
	return km < 1 ? fmt(Math.round(km * 1000), 'meter', 0) : fmt(km, 'kilometer', km < 100 ? 1 : 0);
}
