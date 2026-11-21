# Suggestions and review

Members never edit the catalogue directly. They send a suggestion, a moderator reviews it, and approval applies the change.

## What users see
**Member**
- On a community page, *Suggest a place* opens a form for a new place. On a place page, *Suggest a change* edits its
  details and *Report closed* sends a reason. *Wrong location?* (next to *Suggest an update*, signed in) opens the update form on the map. Each form has an
  optional note for moderators. Signed-out visitors get a sign-in prompt.
- *Me → Suggested* lists their suggestions with a status. A pending one has *Withdraw*.
- The inbox tells them the outcome ([email](email.md)).

**Moderator** (*Staff* tab)
- *Suggestions* is the queue, oldest first. The community picker filters it. The filter and tab live in the URL.
- Each row shows the type, the submitter and an AI badge if [triage](ai-triage.md) ran. Tick rows for bulk approve or
  reject. Open a row for the review page: the note, the submitter's trust score, likely duplicates (new places), and a
  field-by-field diff of old → new. Then *Approve & apply* or *Reject*, with an optional note to the submitter.
- *Photos* is the photo queue: approve, reject, reorder ([photos](photos.md)).

**Adding a place as staff** skips review. For a moderator or admin the same page reads *Add a place* and its button
publishes at once (`POST /staff/places`). It has no note field and no duplicate check, so search the list first. Staff edits to an
existing place are direct too (*Staff → Places*).

## Types and states
| Type | Approval does |
|---|---|
| `NEW_PLACE` | creates the place in that community |
| `UPDATE_PLACE` | patches only the fields the member changed |
| `REPORT_CLOSED` | sets the place to `CLOSED` |

`PENDING` becomes `APPROVED`, `REJECTED` (the member withdrew it: `WITHDRAWN`). Nothing leaves a final state (the table is `packages/core/src/transitions.ts`). A payload
cannot be edited after submission: the member withdraws and sends a new one.

## How it works
- **Submit** (`submitSuggestion`, `packages/core/src/suggestions/service.ts`): rejects a place that is merged or
  archived, and a member with `MAX_PENDING_SUGGESTIONS` already waiting (answer 429).
- **Review** (`reviewSuggestion`): *claims* the row first with one conditional write, so two reviewers or a double
  click cannot apply it twice. It then applies the payload by type (`applyPayload`). If that throws, the claim is undone
  and the suggestion stays pending. Approval adds one to the submitter's trust score and calls `notify`.
- **Bulk** (`reviewMany`): up to `BULK_REVIEW_LIMIT` ids; each succeeds or fails alone. The API also filters ids by
  the queue's community.
- **Duplicates** (`findLikelyDuplicates`): published places in the same community with the same name nearby, or very
  close. It only informs the reviewer.
- **Staff edits** (*Staff → Places*, history, merge) do not use suggestions. They write place events directly
  ([places](places.md)).

## What it touches
- A new place appears in lists, search and the map immediately on approval.
- Approval sets `verifiedAt` on the place, which resets its freshness.
- Triage may review a suggestion before a human does; the human then sees a finished one.
- Withdraw is allowed for the submitter only, and only while pending.

## Change it
- **New type:** add it to `registries/suggestion-types.ts` and `schemas/suggestion.ts`, add a `case` to `applyPayload`,
  add the enum value in `schema.prisma` with a migration, and copy the form route under
  `apps/web/src/routes/c/[community]/suggest`.
- **Change what a reviewer sees:** `apps/web/src/lib/features/suggestions` (`SuggestionQueue`, `SuggestionDiff`).
- **Limits:** the constants named above, in `service.ts`.
