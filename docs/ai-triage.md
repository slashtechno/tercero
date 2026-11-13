# AI triage

Code: `packages/decisions`, `tools/triage`. Runs **only** as a batch on a dev machine (or cron), never in
the request path. The app is fully functional with triage never run: everything simply waits for a human.

## Pipeline (`tools/triage/src`)

```mermaid
flowchart LR
  P[PENDING, untriaged] --> R[rules.ts<br/>duplicates, spam words, risk]
  R -- hardReject --> X[REJECT, auto]
  R --> Q[questions.ts → DecisionProvider]
  Q --> D[policy.ts]
  D --> A[APPROVE / REJECT / REVIEW<br/>+ autoApply?]
  A --> T[(TriageResult)]
  A -- autoApply --> C[core.reviewSuggestion]
```

| File | Responsibility |
|---|---|
| `rules.ts` | Deterministic checks. Each result is explainable. These checks run first. |
| `questions.ts` | The typed questions (`choice` / `score` / `noul`) and the trimmed `state`. |
| `policy.ts` | The thresholds. This file is the only place that decides auto-apply. |
| `pipeline.ts` | Glue code. If a provider fails, the result goes to `REVIEW`. The suggestion then counts as triaged. It waits for a human. |
| `export-labels.ts` | This file writes human decisions and model verdicts to JSONL for fine-tuning. |

## Policy

`tools/triage/src/policy.ts` is the policy. `thresholds` holds every number and `decide()` sets the order of the checks. In short, a hard rule hit rejects automatically. A confident spam verdict only *recommends* rejection; a human confirms. APPROVE needs good faith, quality and low spam together. Only low-risk `UPDATE_PLACE` edits are applied without a human. These edits must contain nothing in `HIGH_RISK_FIELDS` in `rules.ts` and no duplicate flags. They must also come from trusted, confident cases. New places are never auto-published.

## Providers

| Env | Provider | Notes |
|---|---|---|
| `DECISIONS_BASE_URL` | System One HTTP (`POST /v1/systemone`) | This wire protocol is the same for **Ollama**, **Laya** and **Jev**. **Ollama**: 0.40.9 or newer. Run `ollama pull d3`. It is free and local. Decision models accept images. **Laya**: run `pip install "laya[serve]" && laya-serve`. It is free and local. Apple Silicon is OK. **Jev**: `https://api.typesafe.ai`. It is paid. Set `DECISIONS_API_KEY`. |
| `OLLAMA_BASE_URL`, `OLLAMA_MODEL` | Ollama (`gemma4:e2b`) | `LanguageProvider.extract` uses a JSON schema. It is reserved to normalize free text and to describe photos. The pipeline does not use it yet. |

Known limits (Sept 2026): Until you fine-tune it, Laya zero-shot accuracy is near random. For this reason, the
policy is conservative and the label export exists. Keep choice sets < 20 options. Keep state ≤ ~500 tokens.

## Running
```
laya-serve                              # or point DECISIONS_BASE_URL at Jev
bun run triage --dry                    # preview only
bun run triage --limit 100              # write TriageResult rows. The policy applies them automatically.
bun run db:export-labels --since 2026-01-01 > labels.jsonl   # data for fine-tuning
```
