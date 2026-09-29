# AGENTS.md — instructions for AI agents working in this repo

> This file is for AI agents, **not** human documentation. Keep it concise. Human docs live in `docs/`
> (start at `docs/README.md`); agents must read and update those docs too.

## Pillars (non-negotiable)
1. **Humans maintain this without AI.** Prefer boring, explicit code over clever abstractions. If a change
   needs a paragraph to explain, restructure it or write the paragraph in `docs/`.
2. **One source of truth.** Schema → `packages/db/prisma/schema.prisma`. Amenities/categories/roles/suggestion
   types → `packages/shared/src/registries/`. Authz → `packages/authz/src/policy.ts`. Auto-approve policy →
   `tools/triage/src/policy.ts`. Never duplicate these lists in docs or UI; derive from them.
3. **Feature-modular.** A feature = a folder in `apps/api/src/features/<f>` + `apps/web/src/lib/features/<f>`
   + (if needed) a service in `packages/core`. Adding/removing a feature should not touch unrelated folders.
4. **Small files, extracted helpers.** Soft limit ~300 lines/file. Repeated Tailwind class strings → a `$ui`
   component or design token in `app.css`. Repeated logic → a helper in the nearest `lib`/package.
5. **No vendor lock-in at the seams.** Auth (`packages/auth`), storage (`packages/storage`), AI
   (`packages/decisions`), hosting (`BUILD_TARGET`, Dockerfiles) are swappable behind interfaces. Vendor SDKs
   are imported only inside `providers/` folders.
6. **Auth tiers are structural.** API routes exist only under `/public`, `/me`, `/staff/communities/:communityId`,
   `/admin`; middleware lives on the tier router, never per handler. `apps/api/src/tiers.test.ts` enforces this.
7. **Intentional CRUD.** Every entity's allowed operations are listed in `docs/api.md` (CRUD matrix). Do not
   add endpoints outside that matrix without updating it. No raw SQL endpoints, no bulk deletes, deletes of
   referenced taxonomy/communities return 409. Orphans are prevented by FK `onDelete` in the schema.
8. **Docs are stale-resistant.** Docs describe shape + rationale and *point at* generated/derived sources
   (`bun run api:routes`, registries, `schema.prisma`). When you change code, consult the change map in
   `docs/README.md` and update the listed doc in the same change.

## Working rules
- Run `bun run check` (typecheck + biome + vitest) before declaring work done. Web: `bun run --cwd apps/web typecheck`.
  Touched the suggest/review flow or the web shell? Also `bun run e2e`.
- Validation: zod schemas in `packages/shared/src/schemas` are shared by API (`validate()`) and web forms.
- Web data flow: SvelteKit `load` → Hono RPC client (`$lib/api/client.ts`, `unwrap()`); never `+page.server.ts`
  or form actions (they don't exist in the Capacitor static build). Authed areas set `ssr = false`.
- Business rules go in `packages/core` services, not in route handlers, so `tools/*` can reuse them.
- New env var → `.env.example` + the env table in `docs/runbook.md`.
- New amenity/category/suggestion type → registry only; then check the "Owns" list of the affected feature doc.
- Prefer editing an existing ADR over adding a new one when a decision changes.
- Commit messages: imperative, one line why. No attribution trailers.
