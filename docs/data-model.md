# Data model

The schema is `packages/db/prisma/schema.prisma`. Read it for columns. This page has the relations and what happens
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
  Suggestion ||--o| TriageResult : has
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
| a place | Its images, tags, favorites, suggestions, check-ins and history go with it. `core.deletePlace` removes the stored files first. Places merged into it lose their redirect (their `mergedIntoId` becomes null, so old links 404). |
| a community | Refused (409, with a count) while it has places or suggestions. |
| a category | Refused while any place uses it. Re-categorize first. |
| a user | Not removed. `core.deleteAccount` scrubs the row and deletes follows, favorites, check-ins and notifications. Content they made stays, shown under "Former member". |
| a suggestion | Its triage result goes with it. Place history rows keep their data and lose the link. |

## How the data behaves
- **Users.** `User.id` is ours. `(authProvider, authSubject)` is the only link to the sign-in vendor, so no other table
  knows about Clerk. `firstName` and `lastName` are private. `displayName` is the public name. `publicCredit = false`
  hides a user from the activity feed.
- **Amenities** are in `Place.attributes` (JSONB), checked against `amenity-defs.ts`. Adding an amenity needs no
  migration. Filters compare JSON paths, which is fine at community scale. Add a GIN index above about 50,000 places.
- **Status.** A place is `PUBLISHED`, `CLOSED` or `ARCHIVED`. There is no draft: unpublished proposals are `Suggestion` rows.
- **Suggestions.** `Suggestion.type` fixes the shape of `payload` (`suggestionInputSchema`). `applyPayload` in
  `packages/core/src/suggestions/service.ts` has one `case` per type.
- **Hours** are JSON (`weeklyHoursSchema`), read in `Community.timezone`. `null` means unknown. Open-now is computed in
  code (`isOpenAt`), not in SQL.
- **Search.** `Place.searchVector` is a generated Postgres column. Prisma cannot declare one, so the migration is
  hand-edited. Do not change it without reading the migration.
- **`verifiedAt`** is set by approved changes, staff edits and check-ins. **`trustScore`** counts approved suggestions
  and gates triage auto-apply. Members never see it.

## Migrations
- Change `schema.prisma`, then `bun run db:migrate --name <what-changed>`. It writes a migration under
  `packages/db/prisma/migrations` and applies it locally.
- Commit the migration with the schema change. Never edit one that has been deployed. Write a new one.
- Production applies migrations during the API build (`scripts/migrate-on-deploy.sh`). CI runs `bun run db:deploy`.
- Reference data (categories) is upserted by `bun run db:bootstrap`, which the deploy also runs.
