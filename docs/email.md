# Email

The app emails you when a moderator reviews something you submitted, and when a city you asked for is added. Each email
also appears in the in-app inbox.

## What users see
- **Inbox:** *You → Inbox* lists the notifications. A dot on the **You** tab shows unread ones. It refreshes at sign-in
  and when the app regains focus. There is no polling.
- **Email:** the same text, plain, with a link and a line on how to turn emails off.
- **Opt-out:** *You → Settings* has an email switch. It is on by default. Off stops email only. The inbox still fills.

| Event | Who gets it | Text |
|---|---|---|
| A suggestion is approved or rejected | the member who submitted it | the verdict, the reviewer's note, a link to the place |
| A photo is approved or rejected | the member who uploaded it | the verdict and a link to the place |
| A city covers what someone asked for | every member who asked | a link to the city |

Nobody is notified of their own review, of a withdrawal, or when a photo already had that status.

## How it works
1. `suggestions/service.ts`, `images/service.ts` and `communities/requests.ts` call `notify(ctx, userId, {kind, payload})`
   (`packages/core/src/notifications/service.ts`).
2. `notify` always stores a `Notification` row first.
3. It then emails, but only if the user has an address, has not deleted their account, and has the switch on.
   The text comes from `renderNotification` in `packages/shared/src/registries/notification-kinds.ts`, the same
   function the inbox uses. The link uses `PUBLIC_WEB_ORIGIN`.
4. If sending fails, `notify` logs `[notify] email failed` and carries on. The review still succeeds and the inbox row
   exists. There is no retry and no queue.

`EMAIL_PROVIDER` picks the sender (`packages/notify/src/factory.ts`):

| Value | Does |
|---|---|
| `log` (default) | prints each email to the API console (without the address in production); sends nothing |
| `resend` | sends through Resend. Needs `RESEND_API_KEY` and `EMAIL_FROM` on a domain verified in Resend |

Set `PUBLIC_WEB_ORIGIN` on the API as well as the web app, or email links point to the wrong site. The variables are
listed in [configuration](configuration.md). A production start with the localhost sender fails ([production checks](configuration.md#production-checks)).

## What it touches
- A Resend outage cannot block moderation: a review waits for the email a few seconds at most, then goes on without it.
- Deleting an account stops its email. Other admin and moderator actions send nothing.
- Stored rows with a kind the code no longer knows are skipped when the inbox loads.

## Change it
- **New message:** add a schema and a `renderNotification` case in `notification-kinds.ts`, then call `notify` where the
  event happens. The inbox shows it with no web change.
- **New sender (SES, SMTP):** add `packages/notify/src/providers/<name>.ts` that returns `{ name, send }`, add a `case` in
  `factory.ts`, and add its variables in `packages/config/src/spec.ts`.
