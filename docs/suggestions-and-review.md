# Suggestions and review

This page answers how a change reaches the catalogue: what a member submits, what a moderator decides, and what each suggestion state means. Members never write catalogue rows directly; every change goes through a suggestion that a moderator approves (decision [0003](decisions.md#0003)).

## The three types

Each type has one payload shape and one apply step. The list lives in `packages/shared/src/registries/suggestion-types.ts`; the schemas are in `packages/shared/src/schemas/suggestion.ts`.

| Type | Payload | Approval does |
|---|---|---|
| New place (`NEW_PLACE`) | full place details, plus the community | creates a place |
| Update details (`UPDATE_PLACE`) | only the fields the member touched | patches the place |
| Report closed (`REPORT_CLOSED`) | a reason, 3–500 characters | sets the place status to `CLOSED` |

One branch per type in `packages/core/src/suggestions/service.ts` (`applyPayload`). Add a type and the compiler asks you for a payload schema, a branch, and a form.

## What a member does

Two forms: `/c/[community]/suggest` for a new place, and `/c/[community]/p/[place]/suggest` for an update or a closed report. Each has an optional note for moderators (up to 500 characters). A signed-out visitor sees a sign-in prompt instead of the form.

Submitted suggestions appear under `/me` → Suggested, newest first, with a status badge. A pending one has a Withdraw button; the others show only their state.

If you already have the maximum number of suggestions waiting, the submit button returns a message telling you how many are pending and to try again after review. The cap is `MAX_PENDING_SUGGESTIONS` in `packages/core/src/suggestions/service.ts`.

You cannot edit a submitted payload. There is no route for it: withdraw and submit again.

## States

| State | What it means |
|---|---|
| `PENDING` | waiting in the queue; the member can still withdraw |
| `APPROVED` | the reviewer applied the payload; a new place exists, or the place is patched or closed |
| `REJECTED` | nothing was applied; the member is told, with the reviewer's note if one was written |
| `WITHDRAWN` | the member took it back; nothing was applied and no message is sent |

## What a moderator does

The queue is `/staff?communityId=&tab=suggestions`. `?communityId=` narrows it to one community; it is a filter, not a permission. Rows are oldest first, paged (`limit` defaults to 30 and caps at 100).

Open one suggestion to get the review page at `/staff/suggestions/[id]`:

- who submitted it and their trust score, the submitted time, and the member's note;
- the AI triage verdict, if triage has run;
- possible duplicates, for a new place;
- a field-by-field diff of current value → proposed value, including amenities and hours;
- an optional note to the submitter, then Reject or Approve & apply.

The queue also has checkboxes for bulk approve and reject. A batch takes one decision for many ids, at most `BULK_REVIEW_LIMIT`, and each id succeeds or fails on its own; the toast reports how many went through and the first error. Only rows visible under the current filter count as selected.

## What happens when a review fails

Reviewing claims the suggestion first: one conditional write moves it out of `PENDING`, so a double click or a concurrent review cannot apply it twice. If it is no longer pending, the request fails with "Suggestion is already …" and the reviewer sees that message.

If applying the payload throws — an invalid payload, a place that can no longer be edited — the claim is undone. The suggestion stays `PENDING`, ready to review again, and the reviewer sees the error.

## Duplicate hints

For a new place, the review page lists published places in the same community within 0.5 km that share the name (ignoring case and punctuation) or sit within 50 m, nearest first, with the distance in metres. The app does not block the submission; the reviewer decides.

## Photo review

Photos upload from the browser and land `PENDING`; member uploads are never auto-approved. Staff approve or reject them under `/staff/images`, and can reorder a place's gallery there. When a photo is approved or rejected, the uploader gets a notice.

Limits and failures come from `packages/core/src/images/service.ts` and `imageLimits` in `packages/shared/src/schemas/image.ts`:

- too many photos waiting for review (`MAX_PENDING_IMAGES`), or the place already has its maximum: the upload is refused with a message saying so;
- wrong file type, too big, or dimensions outside the allowed range: the upload is refused and the message names the problem;
- storage down: the record is removed and the uploader sees "Photo storage is not available. Try again later." The rest of the page still works.

The record is written before the file, so a stored file always has a record. A crash between the two leaves a record without a file, which Admin → Maintenance lists.

## Notifications

Two kinds, rendered in one place (`packages/shared/src/registries/notification-kinds.ts`), shown in the inbox and copied by email when the person keeps email notifications on:

| Kind | Sent to | When |
|---|---|---|
| `suggestion_reviewed` | the submitter | the suggestion is approved or rejected, with the reviewer's note and a link to the place |
| `image_reviewed` | the uploader | their photo is approved or rejected, with a link to the place |

Neither is sent when you review your own suggestion or moderate your own photo. Withdrawing sends nothing.

## Trust score

Each approved suggestion adds one point to the submitter's trust score (`TRUST_PER_APPROVAL`). The review page shows the submitter's current score next to their name. How the score feeds triage thresholds is in [ai-triage](ai-triage.md).

## AI triage

An optional batch job outside the request path can recommend approve, reject, or review, and can apply low-risk updates on its own. The app works with triage never run: everything just waits for a human. Policy, providers and auto-apply rules are in [ai-triage](ai-triage.md).

## Not allowed

- Editing a suggestion payload after submission, by anyone.
- Submitting a suggestion or a photo for a merged place, or on a merged place at all. A merge is final (decision [0023](decisions.md#0023)).
- Submitting a suggestion or a photo for an archived place: the request is refused with "This place is archived".
- Members changing catalogue data any other way. Staff edits and merges live under `/staff` and are their own audited actions.

## Code map

`packages/core/src/suggestions/service.ts` (submit, review, bulk review, withdraw, duplicate hints) · `apps/api/src/features/suggestions/member.routes.ts` and `staff.routes.ts` (routes) · `apps/web/src/lib/features/suggestions` (`SuggestionCard`, `SuggestionDiff`, `SuggestionQueue`) · `packages/core/src/images/service.ts` (upload, moderate, delete).
