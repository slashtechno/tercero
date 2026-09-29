# Data model

Code: `packages/db/prisma/schema.prisma` (the source of truth — read it), `packages/db/src/repositories/*`.
This page holds only the ERD and the reasoning the schema cannot express.

```mermaid
erDiagram
  User ||--o{ CommunityMembership : has
  Community ||--o{ CommunityMembership : has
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
```

## Deletion rules (why each `onDelete` is what it is)

| Relation | Rule | Reason |
|---|---|---|
| Place → images, tags, favorites, suggestions | Cascade | meaningless without the place; storage objects are removed first by `core.deletePlace` |
| Community → places, suggestions | Restrict (API returns 409 with count) | deleting a community is rare and should be deliberate |
| Category → places | Restrict | re-categorize first; admin UI refuses while in use |
| User → content (`createdBy`, `uploadedBy`, `submittedBy`, `reviewedBy`) | SetNull | content outlives accounts; users are soft-deleted via webhook anyway |
| User → memberships, favorites | Cascade | purely personal |
| Suggestion → TriageResult | Cascade | derived data |

## Choices worth knowing
- **Internal ids everywhere.** `User.id` is ours; `(authProvider, authSubject)` is the only link to the vendor.
  Swapping auth = new provider + backfill of `authSubject`. No other table knows about Clerk.
- **`Place.attributes` is JSONB** validated by `amenitiesSchema` (derived from the amenity registry).
  Adding an amenity is a registry edit, not a migration. Filters use JSON path equality (`attributes->'wifi' = true`),
  fine at community scale; add a GIN index if a community exceeds ~50k places.
- **No `DRAFT` place status.** Unpublished proposals are `Suggestion` rows; a `Place` row always represents
  something that was once published (`PUBLISHED` → `ARCHIVED` hidden everywhere / `CLOSED` hidden from lists, badge on its detail page).
- **`Suggestion.payload` shape is fixed by `type`** (`suggestionInputSchema` discriminated union). The apply logic
  is `packages/core/src/suggestions/service.ts#applyPayload` — one `case` per type.
- **`trustScore`** increments on approved suggestions and gates triage auto-apply. Not user-visible.

## Migrations
`bun run db:migrate --name <what-changed>` creates + applies; `bun run db:deploy` in production/CI.
Never edit a migration that has been deployed; write a new one.
