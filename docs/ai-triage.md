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
| `rules.ts` | deterministic checks; explainable; run first |
| `questions.ts` | the typed questions (`choice` / `score` / `noul`) and the trimmed `state` |
| `policy.ts` | thresholds and the only place that decides auto-apply |
| `pipeline.ts` | glue; any provider failure degrades to `REVIEW` |
| `export-labels.ts` | human decisions + model verdicts → JSONL for fine-tuning |

## Policy (current — mirrors `thresholds` in `policy.ts`)
- Hard rule hit → REJECT, auto.
- Model says spam (P ≥ 0.9, confidence ≥ 0.8) → REJECT recommended, human confirms.
- APPROVE recommended only when good-faith P ≥ 0.8, quality score ≥ 1.5 (0–3) and spam P < 0.2; otherwise REVIEW.
- Auto-apply only for `UPDATE_PLACE` that touches nothing in `HIGH_RISK_FIELDS` (`rules.ts`: name, location,
  category, website, phone), has no duplicate flags, submitter trust ≥ 3, confidence ≥ 0.8. New places are never auto-published.

## Providers

| Env | Provider | Notes |
|---|---|---|
| `DECISIONS_BASE_URL` | System One HTTP (`POST /v1/systemone`) | same wire protocol for **Laya** (`pip install "laya[serve]" && laya-serve`, free, local, Apple Silicon OK) and **Jev** (`https://api.typesafe.ai`, paid, set `DECISIONS_API_KEY`) |
| `OLLAMA_BASE_URL`, `OLLAMA_MODEL` | Ollama (`gemma4:e2b`) | `LanguageProvider.extract` with JSON schema; reserved for normalizing free text / describing photos. Not used by the pipeline yet |

Known limits (Sept 2026): Laya zero-shot accuracy is near random until fine-tuned, hence the conservative
policy and the label export. Keep choice sets < 20 options; state ≤ ~500 tokens.

## Running
```
laya-serve                              # or point DECISIONS_BASE_URL at Jev
bun run triage --dry                    # preview
bun run triage --limit 100              # write TriageResult rows, auto-apply per policy
bun run db:export-labels --since 2026-01-01 > labels.jsonl   # fine-tuning data
```
