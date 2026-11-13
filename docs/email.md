# How email works

This page answers when the app sends email, who gets it, how to switch it off, and how to change the sender or add a new kind of message.

## Where email comes from

One function sends everything: `notify()` in `packages/core/src/notifications/service.ts`. It does two things in order:

1. Writes the in-app `Notification` row. This always happens.
2. Tries to email the same user, if they qualify.

Only two events call it today: a staff decision on a suggestion (`packages/core/src/suggestions/service.ts`) and a staff decision on a photo (`packages/core/src/images/service.ts`). Both pass the same `kind` and `payload` to `notify()`.

## Who gets an email

The recipient is the person who submitted the suggestion or uploaded the photo. Moderators and admins get nothing.

Email is skipped in these cases:

| Case | Result |
| --- | --- |
| The user has no `email` on their account | In-app row only |
| The account is soft-deleted (`deletedAt` set) | In-app row only |
| The user turned `emailNotifications` off | In-app row only |
| The reviewer is the submitter themselves | No notification is created at all |
| The photo already had that status | No notification is created at all |

The in-app inbox lives in `apps/web/src/lib/features/notifications`. Its counter refreshes on sign-in and when the app regains focus. There is no polling and no push (see decision 0011 in `docs/decisions.md`).

## What the email says

`renderNotification()` in `packages/shared/src/registries/notification-kinds.ts` builds the title, body, and app-relative path. The inbox and the email use the same text.

The email is plain text, no HTML. It contains the body, a link built from `PUBLIC_WEB_ORIGIN` and the path, then one line telling the reader how to turn these emails off.

## Turn email off

Each user owns this setting; nobody else can change it. The user sends `emailNotifications: false` through the profile update (`profilePatchSchema` in `packages/shared/src/schemas/user.ts`), which the settings screen under Me → Settings exposes. Every user starts with it on.

Turning it off does not stop in-app notifications. Those are always written.

To stop all email for the whole install, set `EMAIL_PROVIDER=log`. The app then prints each message to the API console and sends nothing.

## Configure a provider

Email settings are declared in `packages/config/src/spec.ts`. Read the rows there rather than copying values from this page.

`EMAIL_PROVIDER` defaults to `log`. It accepts `log` or `resend`.

- `log` prints the message to the API console and sends nothing. This is the local default: you see `[email] to=… subject="…"` in the terminal and the recipient gets no mail.
- `resend` posts to the Resend REST API. It needs `RESEND_API_KEY`. `EMAIL_FROM` is the sender, and its domain must be verified in Resend. Production refuses the localhost default sender.

Set `PUBLIC_WEB_ORIGIN` on both the web app and the API. The API uses it to build the links inside the email, so the wrong value gives links to the wrong host.

An unknown value in `EMAIL_PROVIDER` throws `Unknown EMAIL_PROVIDER "…"` when the provider is built, so the API fails to start instead of silently dropping mail.

## When it fails

A failed send never fails the action that triggered it. `notify()` catches the error and logs `[notify] email failed` with the error to the API console. The review or moderation still completes, and the in-app notification is already stored.

A non-2xx answer from Resend throws `Resend <status>: <body>`, which you will find in that log line. There is no retry and no queue: a message lost this way is lost. The user still has the in-app row, so check the inbox before assuming they were never told.

## Add a kind

1. Add an object to the `notificationSchema` union in `packages/shared/src/registries/notification-kinds.ts` with its `kind` literal and payload shape.
2. Add a `case` to `renderNotification()` in the same file that returns `title`, `body`, and an app-relative `path`.
3. Call `notify(ctx, userId, { kind, payload })` from the core service where the event happens.

Stored rows whose kind no longer exists are dropped by `parseNotification()` instead of breaking the inbox, so removing a kind is safe.

## Add a provider

1. Write one file in `packages/notify/src/providers/` that returns an `EmailProvider` (see `provider.ts`: `name` plus `send()`).
2. Add one `case` to `createEmailProvider()` in `packages/notify/src/factory.ts`.
3. Add its variables to `packages/config/src/spec.ts`.

Nothing outside `packages/notify` imports a vendor. Core and the API only see the `EmailProvider` interface.

Push notifications are not built. Decision 0011 defers them; when that changes, push becomes another delivery channel inside `notify()`.
