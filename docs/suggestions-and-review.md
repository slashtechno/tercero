# Suggestions and review

Members never edit a place directly. They send a suggestion, a moderator reviews it, and approval applies the change.

## What users see
**Member**
- On a city page, *Add a place* opens a form for a new place. On a place page, *Suggest a change* opens the
  same form filled in, with a *Report closed* tab that asks for the reason. The place form has an
  optional note for moderators. Signed-out visitors are asked to sign in first ([roles-and-auth](roles-and-auth.md)).
- *You → Contributions* lists their suggestions, and what they changed directly as staff, with a status. A pending one has *Withdraw*.
- The inbox tells them the outcome ([email](email.md)).

**Moderator** (*Staff* tab; a dot shows while anything waits, from `GET /staff/waiting`)
- *Suggestions* is the queue, oldest first. Each row says what the suggestion does: the fields it changes, the address of
  a new place, or the reason for a closure. With several cities, a picker filters it. The filter and tab live in the URL.
- Tick rows, or *Select all*, for bulk approve or reject. A bulk approval leaves every suggestion that has something to check, so nobody
  approves a duplicate unread.
- Open a row to review it: who sent it and how their earlier suggestions were decided, their note, *Before you decide*
  (below), then the change itself. The buttons stay at the bottom of the screen. *Approve* acts at once, *Reject* asks for an optional reason, and
  *Edit and approve* opens the place form with the suggestion filled in. The member sees the reason or note.
- After a decision the next waiting suggestion opens, in the city the list was filtered to (`next.ts`). With none left it goes back. *Skip* moves on without
  deciding. Keys: `A` approve, `R` reject, `N` skip.
- *Changes* lists every change made to places, newest first, whoever made it: staff directly (“By …”) or a member
  through a suggestion (“Suggested by …, approved by …”). Each row opens to show the change. *Show* narrows it to one kind,
  or switches to the rejected or withdrawn suggestions, which changed nothing.
- *Photos* is the photo queue: approve or reject ([photos](photos.md)).

**Moderators choose.** Their form for a new place or an edit has two buttons. *Publish place* or *Save changes* acts at once and appears in
*Changes*. *Send as a suggestion* puts it in the queue like anyone else's, for a second look. An AI app that a moderator
[connected](ai-app.md) can only do the second. Anyone with the role can approve any suggestion, also their own.

**Already listed?** Before a new place is sent, members and staff are asked to confirm when a listed place looks the same
(`GET /public/places/similar`).

## Before you decide
The review page lists what a reviewer cannot see in the suggestion itself, and shows nothing when all is fine. The list
informs; a person always decides.

- **Checks** (`suggestionChecks`, `packages/core/src/suggestions/checks.ts`) are plain code, computed when the page opens.
  Each kind is one line of the `SuggestionCheck` type, and `check-text.ts` on the web words it. Two changes to one place
  only count as a conflict when they set the same field or fact.

## Types and states
| Type | Approval does |
|---|---|
| `NEW_PLACE` | creates the place, in the city its pin is in |
| `UPDATE_PLACE` | patches only the fields the member changed |
| `REPORT_CLOSED` | sets the place to `REMOVED` |

`PENDING` becomes `APPROVED`, `REJECTED` (the member withdrew it: `WITHDRAWN`). A decision is final (the table is `packages/core/src/transitions.ts`). A member
cannot edit a suggestion after sending it: they withdraw it and send a new one.

## How it works
- **Submit** (`submitSuggestion`, `packages/core/src/suggestions/service.ts`): rejects a place that is merged or
  removed.
- **Review** (`reviewSuggestion`): *claims* the row first with one conditional write, so two reviewers or a double
  click cannot apply it twice. It then applies the payload by type (`applyPayload`). Both happen in one transaction, so when applying fails the
  suggestion is still pending. Then it calls `notify`.
- **Corrected version:** the review may carry its own `payload`. `Suggestion.payload` keeps what the member sent and
  `Suggestion.appliedPayload` holds what was applied. The member's list and the message say *approved with changes*.
- **An update changes only what it names**, fact by fact (`applyPlacePatch`), so a suggestion that waited does not undo
  newer edits to other fields.
- **Bulk** (`reviewSuggestions`): up to `BULK_REVIEW_LIMIT` ids; each succeeds or fails alone.
- **Duplicates** (`findLikelyDuplicates`): places within `NEAR_KM` where one name is the
  other or contains it. Distance alone never counts, because shops downtown are metres apart. A new place is compared with
  listed and removed places, and with other waiting ones.
- **Staff edits** (*Staff → Places*, merge) are not suggestions. Every change, theirs and approved ones, is a
  `PlaceEvent` ([places](places.md)), and *Changes*, a place's *Changes* tab and a person's page all read that one log.

## What it touches
- A new place appears in lists, search and the map immediately on approval.
- Approving a new place or a change sets `verifiedAt`, which resets the freshness. Approving a closed report does not.
- Withdraw is allowed for the submitter only, and only while pending.

## Change it
- **New type:** add it to `registries/suggestion-types.ts` and `schemas/suggestion.ts`, add a `case` to `applyPayload`,
  add the enum value in `schema.prisma` with a migration, and copy the form route under
  `apps/web/src/routes/add`.
- **Change what a reviewer sees:** `apps/web/src/lib/features/suggestions` (`SuggestionQueue`, `gist.ts`,
  `ReviewChecks`).
- **Change how old and new are shown:** `apps/web/src/lib/features/changes`. `toChanges` works out what differs and gives
  each field a kind (value, text, hours, set, pin); `PlaceDiff` draws each kind with its own component. The review page
  and the change log both use it. A new field needs a label in `field-labels.ts`, or it does not show.
- **Add a check:** a kind in `SuggestionCheck` and its rule in `checks.ts`, and a sentence in `check-text.ts`.
