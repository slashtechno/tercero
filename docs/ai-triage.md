# AI triage

Triage reads each new suggestion before a moderator does. It leaves a recommendation (approve, reject, or review),
a confidence, and the reasons. For a narrow set of safe edits it applies the change itself. Everything else still waits
for a human.

Triage is optional. It never runs inside the app. You run it yourself, in batches, from a terminal. If you never run
it, nothing breaks: every suggestion just waits in the queue.

## Run it

1. Start a decision model. The simplest is Ollama (version 0.40.9 or newer):
   ```
   ollama pull d3
   ```
2. Put these in the repo's `.env`. The same file holds `DATABASE_URL`, which triage also needs:
   ```
   DECISIONS_BASE_URL=http://localhost:11434
   DECISIONS_MODEL=d3
   ```
3. Preview. This reads suggestions and prints what triage would do, and it writes nothing:
   ```
   bun run triage --dry
   ```
4. Run it for real. It stores one result per suggestion and applies the safe ones:
   ```
   bun run triage --limit 100
   ```

`--limit` defaults to 50. A suggestion is triaged once: after it has a stored result, later runs skip it, even if the
result was "review". To triage often, run the command on a schedule (cron, or a GitHub Actions job with `DATABASE_URL`
as a secret). Nothing in the repo schedules it.

Without `DECISIONS_BASE_URL`, triage runs the rules below only. That already catches obvious spam, but it can never
approve anything.

## What happens to one suggestion

1. **Rules** run first. They are plain code, cost nothing, and always give the same answer. If a rule says "reject",
   triage rejects the suggestion and applies that at once. The decision model is not asked.
2. **The model** gets a short summary of the suggestion (name, category, description, address, website, amenities,
   the member's note) and a few questions. Members-only fields such as the Wi-Fi password are never sent.
3. **The policy** combines the rules, the model's answers, and the member's trust score into one recommendation.
4. **The result** is stored. A moderator sees it next to the suggestion. If the policy allows it, triage also applies
   the review, with the note "Automatically applied by triage".

If the model server is down or answers badly, triage records the error as a note and falls back to "review". That
suggestion then counts as triaged and goes to a human.

## The rules

| Rule | Effect |
|---|---|
| The text contains `viagra`, `casino` or `crypto giveaway` | Reject, applied automatically |
| A new place sits within 20 m of an existing place in the same community | Note "near-exact duplicate"; blocks auto-apply |
| A new place has the same name as a place within 0.5 km, or sits within 50 m of any place | Lists the likely duplicates; blocks auto-apply |
| The description contains a link (`http://` or `https://`) | Recorded, shown to the reviewer |
| A new place name is shorter than 3 characters | Recorded, shown to the reviewer |
| An update touches `name`, `location`, `categorySlug`, `website` or `phone` | Note "high-risk fields"; blocks auto-apply |

The rules live in `tools/triage/src/rules.ts`.

## The questions

The model answers these for every suggestion:

| Question | Kind | Meaning |
|---|---|---|
| `spam` | yes/no | Is it spam, advertising, or not a real place? |
| `good_faith` | yes/no | Does it look like a real attempt to describe a public place? |
| `quality` | score 0–3 | How complete and useful is it? |

It also answers `category` (new places) and `credible` (closed reports). The policy does not read those two. They are
stored so a reviewer can see them. The questions live in `tools/triage/src/questions.ts`.

## How it decides

`decide()` in `tools/triage/src/policy.ts` checks these in order, and the first match wins. Every number is in the
`thresholds` object at the top of that file.

1. A rule said reject → **reject, applied automatically**.
2. The model gave no answers → **review**.
3. The model is very sure it is spam → **reject, not applied.** A human confirms every rejection of a real person.
4. Good faith, quality and low spam are not all good enough → **review**.
5. Otherwise → **approve.** It is applied automatically only when all of these hold:
   - the suggestion is an update to an existing place, not a new place;
   - it touches none of the high-risk fields and has no duplicate flags;
   - the member's trust score is high enough (each approval adds one point);
   - the model is confident enough.

So triage never publishes a new place by itself, never applies a rejection that came from the model, and never
touches a name, location, category, website or phone.

## Where you see the result

- The staff queue shows a badge on each suggestion: "AI: approve 87%".
- The review page shows the recommendation, the confidence, and which model made it.
- Members do not see triage results.

## Which model server

Triage talks to any server that speaks the "System One" protocol: `POST /v1/systemone` with a state and typed
questions, answered with typed answers (never free text). Ollama, Laya and Jev all do. You pick one with
`DECISIONS_BASE_URL`, and add `DECISIONS_API_KEY` if the server wants a key. The client is
`packages/decisions/src/providers/system-one-http.ts`. A decision model that is not yet tuned for this job can be close
to random, so the policy is strict on purpose. Keep the choice lists short and the summary small.

Photos are not triaged. Decision models in Ollama can read images, so photo triage is possible. It would need new
questions and a change to the provider to send the image. Moderators review photos by hand today
([suggestions-and-review](suggestions-and-review.md)).

## Improve it

- **Tune the cut-offs:** edit `thresholds` in `policy.ts`, then run `bun run triage --dry` on real suggestions and read
  the output. `policy.test.ts` shows the expected outcomes.
- **Add a rule:** add a check in `rules.ts`. Add its field to `RuleHits` if the policy needs it.
- **Add a question:** add it in `questions.ts`, and read the answer in `policy.ts`. Keep a choice list under 20 items.
- **Train a model on your own decisions:** `bun run db:export-labels --since 2026-01-01 > labels.jsonl` writes one
  line per reviewed suggestion: the summary, what the human decided, and what the model said.
