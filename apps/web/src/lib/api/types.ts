import type { Api, Data } from './client.ts';

/** Response types derived from the API — never hand-written DTOs. */
type PlacesApi = Api['public']['places'];
export type PlaceSummary = Data<PlacesApi['$get']>['items'][number];
/** A place on the map: just enough to draw and name it. The preview card loads the rest when it is tapped. */
export type Pin = Data<PlacesApi['pins']['$get']>['pins'][number];
export type Community = Data<Api['public']['communities']['$get']>[number];
/** One city, with its counts. */
export type CommunityPage = Data<Api['public']['communities'][':slug']['$get']>;
export type ActivityItem = Data<
	Api['public']['communities'][':slug']['activity']['$get']
>['items'][number];
export type Category = Data<Api['public']['categories']['$get']>[number];
/** The filters that match at least one place in a city. */
export type FilterOptions = Data<Api['public']['communities'][':slug']['filters']['$get']>;
export type Tag = Data<Api['public']['tags']['$get']>[number];
/** Something the signed-in person did for a place: a suggestion, or a direct change as staff. */
export type Contribution = Data<Api['me']['contributions']['$get']>['items'][number];
export type Suggestion = Extract<Contribution, { kind: 'SUGGESTION' }>['suggestion'];
export type Favorite = Data<Api['me']['favorites']['$get']>['items'][number];
export type Notification = Data<Api['me']['notifications']['$get']>['items'][number];
export type StaffSuggestion = Data<Api['staff']['suggestions'][':id']['$get']>;
/** A row of the staff queue (unlike a member's own suggestion, it carries the submitter). */
export type QueueItem = Data<Api['staff']['suggestions']['$get']>['items'][number];
export type StaffPlace = Data<Api['staff']['places'][':id']['$get']>;
/** One change to a place: a staff edit, or an approved suggestion. */
export type PlaceChange = Data<Api['staff']['places']['events']['$get']>['items'][number];
export type PendingImage = Data<Api['staff']['images']['pending']['$get']>['items'][number];
export type AdminCommunity = Data<Api['admin']['communities']['$get']>[number];
export type AdminUser = Data<Api['admin']['users']['$get']>['items'][number];
export type AdminUserDetail = Data<Api['admin']['users'][':id']['$get']>;
export type UserPlace = Data<Api['admin']['users'][':id']['places']['$get']>['items'][number];
export type UserImage = Data<Api['admin']['users'][':id']['images']['$get']>['items'][number];
export type UserCheckIn = Data<Api['admin']['users'][':id']['check-ins']['$get']>['items'][number];
export type OrphanAccount = Data<Api['admin']['maintenance']['accounts']['$get']>['items'][number];
export type OrphanFile = Data<Api['admin']['maintenance']['files']['$get']>['items'][number];
export type MissingPhoto = Data<Api['admin']['maintenance']['photos']['$get']>['items'][number];
