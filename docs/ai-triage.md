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

## The rules, the questions and the decision

- **Rules** are plain code in `tools/triage/src/rules.ts`: spam words, near-duplicate places, links in the description,
  very short names, and edits to high-risk fields. A rule can reject at once, or block auto-apply.
- **Questions** for the model are in `tools/triage/src/questions.ts`. The policy reads `spam`, `good_faith` and `quality`.
  It stores the model's other answers so a reviewer can see them.
- **The decision** is `decide()` in `tools/triage/src/policy.ts`. The first match wins, in this order: a rule rejects;
  the model gave no answers (review); the model is sure it is spam (reject, not applied); the scores are too low
  (review); otherwise approve. Every threshold is in the `thresholds` object at the top of that file.

Triage never publishes a new place by itself, never applies a rejection that came from the model, and never applies an
edit to a name, location, category, website or phone. Auto-apply needs an update to an existing place, no duplicate
flags, a trusted member and a confident model.

## Where you see the result

- The staff queue shows a badge on each suggestion: "AI: approve 87%".
- The review page shows the recommendation, the confidence, and which model made it.
- Members do not see triage results.

## Which model server

Triage talks to any server that speaks the "System One" protocol: `POST /v1/systemone` with a state and typed
questions, answered with typed answers (never free text). Ollama, Laya and Jev all do. You pick one with
`DECISIONS_BASE_URL`, and add `DECISIONS_API_KEY` if the server wants a key. The client is
`packages/decisions/src/providers/system-one-http.ts`. Keep the choice lists short and the summary small.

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
