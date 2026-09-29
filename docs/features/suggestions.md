# Feature: suggestions

**Owns:** `apps/api/src/features/suggestions`, `apps/web/src/lib/features/suggestions`,
`packages/core/src/suggestions`, `packages/shared/src/registries/suggestion-types.ts`, `schemas/suggestion.ts`.

The only path by which members change catalog data.

```mermaid
stateDiagram-v2
  [*] --> PENDING : member submits
  PENDING --> WITHDRAWN : owner withdraws
  PENDING --> APPROVED : staff (or triage auto-apply) — payload applied
  PENDING --> REJECTED : staff (or triage hard rule)
```

| Type | Payload | Apply |
|---|---|---|
| `NEW_PLACE` | `placeDetailsSchema` | `createPlace` (duplicates surfaced to reviewer) |
| `UPDATE_PLACE` | `placePatchSchema` (only touched fields) | `patchPlace` |
| `REPORT_CLOSED` | `{ reason }` | `setPlaceStatus('CLOSED')` |

| Aspect | Where |
|---|---|
| Submit / list own / withdraw | `/me/suggestions` |
| Queue / detail (+duplicates) / review | `/staff/communities/:id/suggestions` |
| Diff view | `SuggestionDiff.svelte` (current → proposed, amenities via registry) |
| Trust | approval bumps `User.trustScore` (`TRUST_PER_APPROVAL`) |

Add a type: registry entry → schema variant → `case` in `applyPayload` → form UI in the web feature folder.
