import type { Topic } from './facts.ts';

/**
 * What people can say about a place. This list is the whole system: the form, place page, filters, suggestion diff,
 * history and CSV are drawn from it, so adding, renaming or removing something is an edit to this file only.
 *
 * A fact is a short statement that is true or not known yet. Give it `no` when a clear "no" also helps someone decide
 * ("No Wi-Fi"); without it there is no such answer ("not lively" says nothing). Each topic also has one note, in the
 * person's own words. Add a fact only for something people look for or compare. The rest belongs in the note.
 *
 * Keys are stored, so keep them when you change a label. A topic and a fact cannot share a key.
 */
export const topics: readonly Topic[] = [
	{
		key: 'cost',
		label: 'Cost',
		hint: 'Coffee $4, day pass $15',
		facts: [
			{ key: 'free', label: 'Free', quick: 'coins' },
			{ key: 'priceLow', label: 'Low cost' },
			{ key: 'priceModerate', label: 'Moderate' },
			{ key: 'priceHigh', label: 'High' },
			{ key: 'purchase', label: 'Purchase required', no: 'No purchase needed' },
		],
	},
	{
		key: 'work',
		label: 'Wi-Fi and power',
		hint: 'Password is coffee123, outlets by the wall',
		facts: [
			{ key: 'wifi', label: 'Wi-Fi', no: 'No Wi-Fi', quick: 'wifi' },
			{ key: 'outlets', label: 'Power outlets', no: 'No power outlets', quick: 'plug' },
		],
	},
	{
		key: 'food',
		label: 'Food and drink',
		hint: 'Kitchen closes at 3',
		facts: [
			{ key: 'drinks', label: 'Drinks', no: 'No drinks' },
			{ key: 'snacks', label: 'Snacks', no: 'No snacks' },
			{ key: 'meals', label: 'Meals', no: 'No meals' },
		],
	},
	{
		key: 'restrooms',
		label: 'Restrooms',
		hint: 'Ask at the counter for the code',
		facts: [
			{ key: 'restroom', label: 'Restroom', no: 'No restroom', quick: 'restroom' },
			{ key: 'restroomSeveral', label: 'More than one' },
			{ key: 'restroomNeutral', label: 'Gender-neutral', no: 'No gender-neutral restroom' },
			{ key: 'restroomClean', label: 'Clean' },
		],
	},
	{
		key: 'space',
		label: 'Space',
		hint: 'Long tables upstairs',
		facts: [
			{ key: 'indoor', label: 'Indoor' },
			{ key: 'outdoor', label: 'Outdoor' },
			{ key: 'seating', label: 'Seating', no: 'No seating' },
			{ key: 'seatingPlenty', label: 'Plenty of seats' },
			{ key: 'naturalLight', label: 'Natural light' },
			{ key: 'bright', label: 'Bright' },
			{ key: 'dim', label: 'Dim' },
		],
	},
	{
		key: 'vibe',
		label: 'Vibe',
		hint: 'Quiet before noon, live music on Fridays',
		facts: [
			{ key: 'quiet', label: 'Quiet' },
			{ key: 'lively', label: 'Lively' },
			{ key: 'liveMusic', label: 'Live music' },
			{ key: 'familyFriendly', label: 'Family friendly', quick: 'users' },
			{ key: 'localOwned', label: 'Locally owned' },
			{ key: 'revisit', label: 'Worth many visits' },
			{ key: 'seasonal', label: 'Changes with the season' },
		],
	},
	{
		key: 'access',
		label: 'Accessibility',
		hint: 'Use the side door',
		facts: [
			{
				key: 'stepFree',
				label: 'Step-free entrance',
				no: 'No step-free entrance',
				quick: 'accessible',
			},
			{ key: 'ramp', label: 'Wheelchair ramp', no: 'No wheelchair ramp' },
		],
	},
	{
		key: 'arriving',
		label: 'Getting there',
		hint: '2 hour limit on the street',
		facts: [
			{ key: 'transit', label: 'Public transit nearby', no: 'No public transit nearby' },
			{ key: 'bikeParking', label: 'Bike parking', no: 'No bike parking', quick: 'bike' },
			{ key: 'streetParking', label: 'Street parking', no: 'No street parking' },
			{ key: 'parkingLot', label: 'Parking lot', no: 'No parking lot' },
			{ key: 'parkingEasy', label: 'Easy to park' },
		],
	},
];
