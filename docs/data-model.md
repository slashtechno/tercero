# Data model

Code: `packages/db/prisma/schema.prisma` (the source of truth — read it), `packages/db/src/repositories/*`.
This page holds only the ERD and the reasons the schema cannot show.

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

## Deletion rules (why each `onDelete` is what it is)

| Relation | Rule | Reason |
|---|---|---|
| Place → images, tags, favorites, suggestions, check-ins, events | Cascade | meaningless without the place; storage objects are removed first by `core.deletePlace` |
| Place → mergedInto | SetNull | hard-deleting the survivor leaves the archived duplicate without a redirect |
| Community → places, suggestions | Restrict (API returns 409 with count) | deleting a community is rare and should be deliberate |
| Category → places | Restrict | re-categorize first; admin UI refuses while in use |
| User → content (`createdBy`, `uploadedBy`, `submittedBy`, `reviewedBy`) | SetNull | content outlives accounts; deleting an account scrubs the row (`core.deleteAccount`) rather than removing it |
| User → follows, favorites, check-ins, notifications | Cascade (and deleted explicitly on account deletion) | purely personal |
| User / Suggestion → PlaceEvent (`actor`, `suggestion`) | SetNull | history outlives accounts |
| Suggestion → TriageResult | Cascade | derived data |

## Choices worth knowing
- **Private and public names.** `firstName`/`lastName` (from sign-up, editable) are private: only the user and admins
  see them. `displayName` is the **public** name ("Ana R." by default, `defaultPublicName`), the only name that other
  members see. `publicCredit = false` hides the user from the activity feed and makes the activity anonymous. The daily vendor
  refresh updates the private names only.
- **Internal ids everywhere.** `User.id` is ours. `(authProvider, authSubject)` is the only link to the vendor.
  To swap auth, set a new provider and backfill `authSubject`. No other table knows about Clerk.
- **`Place.attributes` is JSONB**; `amenitiesSchema` checks it against the amenity registry. To add an amenity, edit the
  registry; no migration is needed. Filters use JSON path equality (`attributes->'wifi' = true`), sufficient at
  community scale; add a GIN index above ~50k places. A registry entry can set three options. `requires` is a parent key: the field stays only while the parent has a value. `visibility: 'members'` makes the API remove the field for callers who are not signed in (see `serializePlace` in `apps/api/src/features/places/serialize.ts`). `quick` shows the field as a filter chip.
- **No `DRAFT` place status.** Unpublished proposals are `Suggestion` rows. A `Place` row always is a place that was published before. It moves from `PUBLISHED` to `ARCHIVED` or `CLOSED`. `ARCHIVED` places are hidden everywhere. `CLOSED` places are hidden from lists and show a badge on their detail page.
- **The `type` field fixes the `Suggestion.payload` shape** (`suggestionInputSchema` discriminated union). The apply
  logic is `packages/core/src/suggestions/service.ts#applyPayload`, one `case` per type.
- **`Place.hours`** is JSON (`weeklyHoursSchema`); `null` = unknown, in `Community.timezone`. An `exceptions` list
  holds date ranges; each item has `from`, `to`, `intervals`, and `note`. An exception replaces the weekly hours for
  those dates, and empty `intervals` means closed. No migration is needed. The code computes open-now (`isOpenAt`),
  not SQL.
- **`Place.verifiedAt`** refreshes on any approved change, staff edit, or check-in. The place page shows its age.
- **`Place.searchVector`** is a generated Postgres column; see [decisions](decisions.md#0009).
- **A merge archives the duplicate; it never deletes it.** The duplicate keeps `mergedIntoId`, so old links redirect.
  Its images, favorites, check-ins and suggestions move to the survivor in one transaction.
- **`trustScore`** increments on approved suggestions and controls triage auto-apply. It is not user-visible.

## Migrations
`bun run db:migrate --name <what-changed>` creates and applies a migration. `bun run db:deploy` applies migrations in
production and CI. Never edit a deployed migration; write a new one.
