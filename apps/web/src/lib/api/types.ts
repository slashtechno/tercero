import type { Api, Data } from './client.ts';

/** Response types derived from the API — never hand-written DTOs. */
export type PlaceSummary = Data<
	Api['public']['communities'][':communitySlug']['places']['$get']
>['items'][number];
export type PlaceDetail = Data<
	Api['public']['communities'][':communitySlug']['places'][':placeSlug']['$get']
>;
export type Community = Data<Api['public']['communities']['$get']>[number];
export type Category = Data<Api['public']['categories']['$get']>[number];
export type Tag = Data<Api['public']['tags']['$get']>[number];
export type Suggestion = Data<Api['me']['suggestions']['$get']>[number];
export type StaffSuggestion = Data<
	Api['staff']['communities'][':communityId']['suggestions'][':id']['$get']
>;
export type StaffPlace = Data<Api['staff']['communities'][':communityId']['places'][':id']['$get']>;
export type PendingImage = Data<
	Api['staff']['communities'][':communityId']['images']['pending']['$get']
>[number];
export type Favorite = Data<Api['me']['favorites']['$get']>[number];
export type AdminUser = Data<Api['admin']['users']['$get']>[number];
