# Data model

The schema is `packages/db/prisma/schema.prisma`. Read it for columns. [database](database.md) covers connecting and migrating. This page has the relations and what happens
when a row is deleted. Repositories (`packages/db/src/repositories`) are the only code that queries the database.

```mermaid
erDiagram
  Community ||--o{ Place : contains
  Place ||--o{ PlaceImage : has
  User ||--o{ PlaceImage : uploads
  User ||--o{ Favorite : has
  Place ||--o{ Favorite : has
  Community ||--o{ Suggestion : scopes
  Place o|--o{ Suggestion : targets
  User ||--o{ Suggestion : submits
  Place ||--o{ PlaceEvent : history
  Suggestion |o--o{ PlaceEvent : caused
  Place ||--o{ CheckIn : has
  User ||--o{ CheckIn : makes
  Place |o--o{ Place : mergedInto
  User ||--o{ Notification : receives
  User ||--o{ CityRequest : asks
```

## What happens on delete
| Delete this | Effect |
|---|---|
| a place | Its images, favorites, suggestions, check-ins and history go with it. `core.deletePlace` then removes the stored files. Duplicates merged into it are deleted too, so their old links stop working. Notifications about it stay in people's inboxes. |
| a city | Its places, with their suggestions, and the waiting new places move to the cities that cover them. Refused (409, with a count) when one has none. Decided suggestions without a place go with it. |
| a user | Not removed. `core.deleteAccount` scrubs the row and deletes favorites, check-ins, notifications and city requests. Content they made stays, shown under "Former member". |
| a suggestion | Place history rows keep their data and lose the link. |

## How the data behaves
- **Users.** `User.id` is ours. `(authProvider, authSubject)` is the only link to the sign-in vendor, so no other table
  knows about Clerk. `firstName` and `lastName` are private. Staff see `displayName`.
  Visitors see no names.
- **Facts** are in `Place.attributes` (JSONB), one flat object checked against `fact-defs.ts`: a fact's key holds true or
  false, a topic's key holds its note, and a missing key means unknown. Adding one needs no migration. Filters compare JSON
  paths, which is fine for a few cities. Add a GIN index above about 50,000 places.
- **Category.** `Place.categorySlug` names an entry of `registries/categories.ts`. There is no table, and the API refuses other slugs. A slug
  that has left the list reads as *Other*.
- **Status.** A place is `PUBLISHED` or `REMOVED` (it closed, or should not be listed; only staff see it). There is no draft: unpublished proposals are `Suggestion` rows.
- **Suggestions.** `Suggestion.type` fixes the shape of `payload` (`suggestionInputSchema`). `applyPayload` in
  `packages/core/src/suggestions/service.ts` has one `case` per type. `appliedPayload` holds a moderator's corrected version;
  null means it was applied as sent.
- **Hours** are JSON (`weeklyHoursSchema`), read in `Community.timezone`. `null` means unknown. Open-now is computed in
  code (`isOpenAt`), not in SQL.
- **Search.** `Place.searchVector` is a generated Postgres column. Prisma cannot declare one, so the migration is
  hand-edited. Do not change it without reading the migration.
- **`verifiedAt`** is set by approved new places and changes, staff edits and check-ins.
- **`RateLimitHit`** has no relations. It holds request counters and is written only by `rateLimitsRepo`. Rows are
  safe to delete.

## Migrations
See [database](database.md#change-the-schema).
