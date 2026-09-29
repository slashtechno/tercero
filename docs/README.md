# Tercero docs

Human-facing documentation. One source of truth per topic; nothing here repeats what code already declares.

## Map

| Doc | Read it when | Owns (code it describes) |
|---|---|---|
| [onboarding.md](onboarding.md) | your first hour: run it, mental model, worked examples, PR checklist | nothing (guided tour) |
| [architecture.md](architecture.md) | first day; deploying; adding an app or package | repo layout, request flow, build targets, Dockerfiles |
| [data-model.md](data-model.md) | changing tables or relations | `packages/db` (schema is the truth; doc holds rationale + ERD) |
| [api.md](api.md) | adding/changing an endpoint | `apps/api` tiers, CRUD matrix, error envelope |
| [authz.md](authz.md) | roles/permissions questions | `packages/authz`, `packages/auth` |
| [features/*.md](features/) | working on one feature | that feature's folders across api/web/core |
| [ai-triage.md](ai-triage.md) | running or tuning triage; AI provider changes | `packages/decisions`, `tools/triage` |
| [mobile.md](mobile.md) | building the iOS/Android app | `mobile/`, Capacitor build target |
| [runbook.md](runbook.md) | setup, env vars, deploy, migrations, rename, incidents | root scripts, `.env.example`, `tools/db-doctor` |
| [decisions/](decisions/) | "why is it like this?" | ADRs — written once, superseded not edited |
| [dumps/](dumps/) | never, unless re-scaffolding | session snapshots, not authoritative |

## Change map — if you change X, update Y

| Change | Update |
|---|---|
| `schema.prisma` | migration (`bun run db:migrate`), [data-model.md](data-model.md) ERD if relations changed, CRUD matrix in [api.md](api.md) if a new entity |
| Add/remove an API route | nothing generated (`bun run api:routes` prints the list); CRUD matrix in [api.md](api.md) |
| `packages/authz/src/policy.ts` | table in [authz.md](authz.md) |
| A registry in `packages/shared/src/registries/` | nothing — UI, validation and docs derive from it; check the feature doc's "Owns" only if behavior changed |
| Env var | `.env.example` + table in [runbook.md](runbook.md) |
| Auth / storage / AI provider | the matching ADR in [decisions/](decisions/) + [runbook.md](runbook.md) env table |
| Triage thresholds or questions | [ai-triage.md](ai-triage.md) "Policy" section |
| New feature | `docs/features/<name>.md` using the template at the bottom of [features/places.md](features/places.md) |

## Conventions for these docs
- Tables over prose. Mermaid for flows. `<details>` for long optional sections.
- Reference code by path; never paste lists that code can generate.
- Every doc starts with an **Owns** line so the change map is bidirectional.
