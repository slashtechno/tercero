# Data model

The schema is `packages/db/prisma/schema.prisma`. Read it for columns. [database](database.md) covers connecting and migrating. This page has the relations and what happens
when a row is deleted. Repositories (`packages/db/src/repositories`) are the only code that queries the database.

```mermaid
erDiagram
  User ||--o{ CommunityFollow : follows
  Community ||--o{ CommunityFollow : has
  Community ||--o{ Place : contains
  Category ||--o{ Place : classifies
  Place ||--o{ PlaceTag : has
  Tag ||--o{ PlaceTag : has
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
```

## What happens on delete
| Delete this | Effect |
|---|---|
| a place | Its images, tags, favorites, suggestions, check-ins and history go with it. `core.deletePlace` then removes the stored files. Places merged into it lose their redirect (their `mergedIntoId` becomes null, so old links 404). |
| a community | Refused (409, with a count) while it has places or waiting suggestions. Suggestions that were decided go with it. |
| a category | Refused while any place uses it. Re-categorize first. |
| a user | Not removed. `core.deleteAccount` scrubs the row and deletes follows, favorites, check-ins and notifications. Content they made stays, shown under "Former member". |
| a suggestion | Place history rows keep their data and lose the link. |

## How the data behaves
- **Users.** `User.id` is ours. `(authProvider, authSubject)` is the only link to the sign-in vendor, so no other table
  knows about Clerk. `firstName` and `lastName` are private. `displayName` is the public name. `publicCredit = false`
  hides a user from the activity feed.
- **Facts** are in `Place.attributes` (JSONB), one flat object checked against `fact-defs.ts`: a fact's key holds true or
  false, a topic's key holds its note, and a missing key means unknown. Adding one needs no migration. Filters compare JSON
  paths, which is fine at community scale. Add a GIN index above about 50,000 places.
- **Status.** A place is `PUBLISHED`, `CLOSED` or `ARCHIVED`. There is no draft: unpublished proposals are `Suggestion` rows.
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
