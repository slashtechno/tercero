# Connect an AI app (MCP)

A moderator can let an AI app, such as Claude, check places and look for new ones. The app brings its own model and web
search. Tercero only answers its questions, over MCP (the Model Context Protocol), so it needs no AI key and costs nothing.

## Connect it
You need the moderator or admin role, and an app that can add a remote MCP server (often called a custom connector).

1. Once per site: in Clerk, open *Agents → MCP servers*, add `https://<your site>/api/staff/mcp`, and allow public clients to
   connect. Without this every sign-in from an AI app is refused. Then turn on *OAuth applications → Settings → Publish CIMD
   support*, which lets an app connect without a Client ID, if the app supports it too.
2. In the AI app, add the same address as a connector. It opens your site's sign-in page. If the app asks for a Client ID
   instead, create a public application under *OAuth applications* in Clerk, with the callback URL the app shows and *Include
   Audience* on, and paste its Client ID into the app. Leave *Publish DCR support* off: Clerk has deprecated it, and it lets
   anyone register an app with your sign-in.
3. Ask, for example: "Check the waiting suggestions in Princeton against each place's website."

To disconnect it, remove the connector in the AI app. Taking away the moderator role also stops it at once.

**On your computer,** with `AUTH_PROVIDER=dev`, there is no sign-in page. Send the name of a local moderator instead:

```
claude mcp add --transport http tercero-dev http://localhost:8787/staff/mcp --header "x-dev-user: <name>"
```

## What it can do
- **Read** the cities, the categories, the listed places (with the same filters as the website) and the waiting suggestions. It does not see who sent a suggestion, or their note.
- **Suggest** a new place, a change or a closure, each with a web address and a quote from that page. These land in the review
  queue under your name, marked as sent with an AI app ([suggestions-and-review](suggestions-and-review.md)).
- **Not** approve, edit or publish. The app also reads websites, and a page could try to give it orders, so a person decides.

When it sends a suggestion, it gets the warnings a reviewer will see, such as another waiting suggestion for the same thing
(`suggestionChecks`). What no tool can send it tells you in the chat: what it finds about a waiting suggestion, a mistake in
a city's details, a missing category. You decide on the Staff page, change the city in *Admin*, or
[add the category](development.md).

## How it works
- **Tools:** `apps/api/src/features/mcp/tools.ts` lists every tool, and the instructions the app gets. Tools call the same
  functions in `packages/core` as the website, so the same rules apply. Each request stands alone; nothing is kept between them.
  The fields come from the same schemas as the form, so a new category, fact or filter reaches the app by itself.
- **Sign-in:** the first call has no token and answers 401. That answer names the permissions to ask for
  (name and email) and `/public/mcp-sign-in`, which tells the app where to sign in (`apps/api/src/features/mcp/sign-in.ts`). It needs a sign-in provider with OAuth (`oauthIssuer`), which Clerk is.
- **The token works at this address only.** The rest of the API refuses it, so the app cannot act as you there
  (`apps/api/src/middleware/context.ts`).
- **Limits:** an AI app sends every request as a POST, also to read, so only the limit on all requests counts for it ([api](api.md)).

## When something is wrong
| You see | Cause and fix |
|---|---|
| Sign-in works, then the app says it is not authorised | The address in Clerk is missing or is not exactly the one in step 1. With a Client ID: *Include Audience* is off. |
| 403 | Your account is a member. An admin changes that in *Admin → People*. |
| The app does not offer to sign in | `AUTH_PROVIDER` is `dev`, which has no sign-in page for apps. |

## Change it
- **Add a tool:** one `server.registerTool` in `tools.ts`, and a case in `apps/api/src/mcp.test.ts`. Do not add one that approves,
  edits or publishes ([decision 0034](decisions.md#0034)).
- **Another sign-in provider:** see [roles-and-auth](roles-and-auth.md#add-or-swap-a-provider).
