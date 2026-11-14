import type { AmenityDef } from './amenities.ts';

/**
 * The amenity list. Edit this file to add, remove, or change a field. Nothing else needs a change.
 * `requires`: show the field only when the named parent field is set (true, or any enum value except 'none').
 * `hiddenWhen`: hide the field (and drop its value) while the named field has this exact value.
 * `members`: send the value only to signed-in members.
 * `quick`: show a one-tap filter chip for this yes/no field.
 * Order here is the order on the screen.
 */
const yesNo = [
	{ value: 'yes', label: 'Yes' },
	{ value: 'no', label: 'No' },
] as const;

export const amenityDefs = [
	// Cost
	{
		key: 'price',
		label: 'Price level',
		kind: 'enum',
		icon: 'coins',
		group: 'cost',
		options: [
			{ value: 'free', label: 'Free' },
			{ value: 'low', label: 'Low cost' },
			{ value: 'moderate', label: 'Moderate' },
			{ value: 'high', label: 'High' },
		],
	},
	{
		key: 'purchaseRequired',
		label: 'Purchase required',
		kind: 'bool',
		hiddenWhen: { key: 'price', value: 'free' },
		icon: 'coins',
		group: 'cost',
	},
	{ key: 'localOwned', label: 'Locally owned', kind: 'bool', icon: 'heart', group: 'cost' },

	// Facilities
	{ key: 'wifi', label: 'Wi-Fi', kind: 'bool', icon: 'wifi', group: 'facilities', quick: true },
	{
		key: 'wifiPassword',
		label: 'Wi-Fi password',
		kind: 'text',
		icon: 'wifi',
		group: 'facilities',
		placeholder: 'Leave empty if open',
		requires: 'wifi',
		visibility: 'members',
	},
	{
		key: 'outlets',
		label: 'Power outlets',
		kind: 'bool',
		icon: 'plug',
		group: 'facilities',
		quick: true,
	},
	{
		key: 'restroom',
		label: 'Restroom',
		kind: 'bool',
		icon: 'restroom',
		group: 'facilities',
		quick: true,
	},
	{
		key: 'restroomCount',
		label: 'Restrooms',
		kind: 'enum',
		icon: 'restroom',
		group: 'facilities',
		requires: 'restroom',
		options: [
			{ value: 'one', label: 'One' },
			{ value: 'several', label: 'Several' },
		],
	},
	{
		key: 'restroomNeutral',
		label: 'Gender-neutral restroom',
		kind: 'bool',
		icon: 'restroom',
		group: 'facilities',
		requires: 'restroom',
	},
	{
		key: 'restroomClean',
		label: 'Restroom cleanliness',
		kind: 'enum',
		icon: 'restroom',
		group: 'facilities',
		requires: 'restroom',
		options: [
			{ value: 'poor', label: 'Poor' },
			{ value: 'ok', label: 'Fine' },
			{ value: 'good', label: 'Clean' },
		],
	},
	{
		key: 'food',
		label: 'Food & drink',
		kind: 'enum',
		icon: 'cup',
		group: 'facilities',
		options: [
			{ value: 'none', label: 'None' },
			{ value: 'drinks', label: 'Drinks' },
			{ value: 'snacks', label: 'Snacks' },
			{ value: 'meals', label: 'Meals' },
		],
	},

	// Access
	{
		key: 'stepFree',
		label: 'Step-free entrance',
		kind: 'bool',
		icon: 'accessible',
		group: 'access',
		quick: true,
	},
	{ key: 'ramp', label: 'Wheelchair ramp', kind: 'bool', icon: 'accessible', group: 'access' },
	{ key: 'transit', label: 'Near public transit', kind: 'bool', icon: 'bus', group: 'access' },
	{
		key: 'bikeParking',
		label: 'Bike parking',
		kind: 'bool',
		icon: 'bike',
		group: 'access',
		quick: true,
	},
	{
		key: 'parking',
		label: 'Car parking',
		kind: 'enum',
		icon: 'car',
		group: 'access',
		options: [
			{ value: 'none', label: 'None' },
			{ value: 'street', label: 'Street' },
			{ value: 'lot', label: 'Lot' },
		],
	},
	{
		key: 'parkingEasy',
		label: 'Easy to find a space',
		kind: 'enum',
		icon: 'car',
		group: 'access',
		requires: 'parking',
		options: yesNo,
	},
	{
		key: 'parkingLimit',
		label: 'Parking time limit',
		kind: 'text',
		icon: 'clock',
		group: 'access',
		placeholder: 'For example: 2 hours',
		requires: 'parking',
	},
	{
		key: 'parkingEnforced',
		label: 'Limit is enforced',
		kind: 'bool',
		icon: 'car',
		group: 'access',
		requires: 'parkingLimit',
	},

	// Vibe
	{
		key: 'setting',
		label: 'Indoor or outdoor',
		kind: 'enum',
		icon: 'sun',
		group: 'vibe',
		options: [
			{ value: 'indoor', label: 'Indoor' },
			{ value: 'outdoor', label: 'Outdoor' },
			{ value: 'both', label: 'Both' },
		],
	},
	{
		key: 'noise',
		label: 'Noise level',
		kind: 'enum',
		icon: 'volume',
		group: 'vibe',
		options: [
			{ value: 'quiet', label: 'Quiet' },
			{ value: 'moderate', label: 'Moderate' },
			{ value: 'lively', label: 'Lively' },
		],
	},
	{
		key: 'seating',
		label: 'Seating',
		kind: 'enum',
		icon: 'chair',
		group: 'vibe',
		options: [
			{ value: 'none', label: 'None' },
			{ value: 'limited', label: 'Limited' },
			{ value: 'plenty', label: 'Plenty' },
		],
	},
	{
		key: 'lighting',
		label: 'Lighting',
		kind: 'enum',
		icon: 'sun',
		group: 'vibe',
		options: [
			{ value: 'dim', label: 'Dim' },
			{ value: 'medium', label: 'Medium' },
			{ value: 'bright', label: 'Bright' },
		],
	},
	{ key: 'naturalLight', label: 'Natural light', kind: 'bool', icon: 'sun', group: 'vibe' },
	{ key: 'liveMusic', label: 'Live music', kind: 'bool', icon: 'music', group: 'vibe' },
	{
		key: 'familyFriendly',
		label: 'Family friendly',
		kind: 'bool',
		icon: 'users',
		group: 'vibe',
		quick: true,
	},
	{
		key: 'revisit',
		label: 'Worth many visits',
		kind: 'enum',
		icon: 'heart',
		group: 'vibe',
		options: [
			{ value: 'once', label: 'Once is enough' },
			{ value: 'often', label: 'Yes, often' },
			{ value: 'seasonal', label: 'Changes with the season' },
		],
	},
] as const satisfies readonly AmenityDef[];
