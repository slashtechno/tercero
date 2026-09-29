# ADR-0003: Members change data only through suggestions
**Status:** accepted 2026-09-29

**Decision.** No member write path to `Place`. New places and edits are `Suggestion` rows reviewed by community staff or by triage policy. Photos are the one exception and land `PENDING`.

**Why.** Keeps the catalog trustworthy with a tiny staff, gives one review surface for humans and AI, and makes every change auditable (`Suggestion` rows are never deleted).

**Consequences.** Growth is gated by review throughput; `trustScore` + triage auto-apply are the release valves.
