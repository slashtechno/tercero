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
- Tick rows for bulk approve or reject. A bulk approval leaves every suggestion that has something to check, so nobody
  approves a duplicate unread.
- Open a row to review it: the note, how the member's earlier suggestions were decided, *Before you decide* (below), old
  → new for each field that changes, and a map. Then *Approve*, *Reject*, or *Edit first*, which opens the place form with
  the suggestion filled in and approves the corrected version. The optional note goes to the member.
- *All suggestions* lists them in any status, newest first: who decided, the note, and what the member sent if it was corrected.
- *Photos* is the photo queue: approve or reject ([photos](photos.md)).

**Adding a place as staff** skips review. For a moderator or admin the same page reads *Add a place* and its button
publishes at once (`POST /staff/places`). It has no note field. Staff edits to an existing place are direct too
(*Staff → Places*).

**Already listed?** Before a new place is sent, members and staff are asked to confirm when a listed place looks the same
(`GET …/similar-places`).

## Before you decide
The review page lists what a reviewer cannot see in the suggestion itself, and shows nothing when all is fine. The list
informs; a person always decides.

- **Checks** (`suggestionChecks`, `packages/core/src/suggestions/checks.ts`) are plain code, computed when the page opens.
  Each kind is one line of the `SuggestionCheck` type, and `check-text.ts` on the web words it.

## Types and states
| Type | Approval does |
|---|---|
| `NEW_PLACE` | creates the place in that community |
| `UPDATE_PLACE` | patches only the fields the member changed |
| `REPORT_CLOSED` | sets the place to `CLOSED` |

`PENDING` becomes `APPROVED`, `REJECTED` (the member withdrew it: `WITHDRAWN`). A decision is final, except that it goes back to `PENDING` when applying it fails (the table is `packages/core/src/transitions.ts`). A member
cannot edit a suggestion after sending it: they withdraw it and send a new one.

## How it works
- **Submit** (`submitSuggestion`, `packages/core/src/suggestions/service.ts`): rejects a place that is merged or
  archived, and a member with `MAX_PENDING_SUGGESTIONS` already waiting (answer 429).
- **Review** (`reviewSuggestion`): *claims* the row first with one conditional write, so two reviewers or a double
  click cannot apply it twice. It then applies the payload by type (`applyPayload`). If that throws, the claim is undone
  and the suggestion stays pending. Then it calls `notify`.
- **Corrected version:** the review may carry its own `payload`. `Suggestion.payload` keeps what the member sent and
  `Suggestion.appliedPayload` holds what was applied. The member's list and the message say *approved with changes*.
- **An update changes only what it names**, fact by fact (`applyPlacePatch`), so a suggestion that waited does not undo
  newer edits to other fields.
- **Bulk** (`reviewSuggestions`): up to `BULK_REVIEW_LIMIT` ids; each succeeds or fails alone.
- **Duplicates** (`findLikelyDuplicates`): listed places in the same community with the same name nearby, or at
  practically the same spot.
- **Staff edits** (*Staff → Places*, history, merge) do not use suggestions. They write place events directly
  ([places](places.md)).

## What it touches
- A new place appears in lists, search and the map immediately on approval.
- Approval sets `verifiedAt` on the place, which resets its freshness.
- Withdraw is allowed for the submitter only, and only while pending.

## Change it
- **New type:** add it to `registries/suggestion-types.ts` and `schemas/suggestion.ts`, add a `case` to `applyPayload`,
  add the enum value in `schema.prisma` with a migration, and copy the form route under
  `apps/web/src/routes/c/[community]/suggest`.
- **Change what a reviewer sees:** `apps/web/src/lib/features/suggestions` (`SuggestionQueue`, `SuggestionDiff`,
  `ReviewChecks`).
- **Add a check:** a kind in `SuggestionCheck` and its rule in `checks.ts`, and a sentence in `check-text.ts`.
- **Limits:** the constants named above, in `service.ts`.
