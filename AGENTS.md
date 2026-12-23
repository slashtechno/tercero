# AGENTS.md — instructions for AI agents working in this repo

> For AI agents, **not** human documentation. Keep it short. The human docs are `README.md` (entry point, with a
> question → page table) and `docs/` (one file per question or task); read them first and update them as part of any change.

## Goals (the owner set these; they override the status quo)
- **UX target:** people choose this app over Google Maps to find a third place. Judge each screen by that. Speed, a good map, honest filters, and clear place pages matter most.
- **UI balance:** show enough to decide, and no more. Keep each screen to one main action. Put rare filters and details behind one control. Use defaults instead of questions. Fewer choices beat more choices.
- **DX target:** a hobbyist developer can maintain and extend the app without AI. Keep code simple and explicit.
- **Free reign:** nothing in the current structure, UI, UX, or schema is protected. Rewrite it if the result is simpler or better.
- **Cost:** keep operating cost at $0. Hosting: Vercel free plan. Database: Neon free plan. Photos and backups: any S3-compatible bucket (Garage, R2, B2). Backups run as a GitHub Actions job, so nothing runs on your own machines.
- **Operations:** deploy must need no manual SQL. Migrations and seed data run by themselves.
- **Scope:** build what the app will need soon. Leave out far-fetched features.
- **Language:** write docs, UI text, and errors in plain English. Use short sentences, active voice, and one word for one meaning where that helps the reader. Do not force a sentence into fragments to follow a rule. Write "city", never "community", which is only a name in the code.

## Rules that are not obvious from the docs
- **Stay DRY, also retroactively.** When code or markup repeats, extract a helper or `$ui`/feature component in the same change, and move the older copies onto it. Do not leave a second copy behind.
- **Humans maintain this without AI.** Boring, explicit code over clever abstractions. If a change needs a
  paragraph to explain, restructure it or put the paragraph in the relevant `docs/` topic file.
- **Sources of truth are code, not prose.** Schema → `schema.prisma`; lists → `packages/shared/src/registries`;
  roles → `registries/roles.ts` + `packages/authz/src/policy.ts`; env vars → `packages/config/src/spec.ts`; what a reviewer is warned about →
  `packages/core/src/suggestions/checks.ts`. Never restate these in docs or UI; derive or generate (`bun run docs:generate`).
- **Docs answer questions.** Name a page after what a reader asks ("how does email work?"), not after a module. Extend the
  matching `docs/` page first; add a page only for a new question, and add it to the README table. No per-module READMEs,
  no ADR files (use `docs/decisions.md`). Describe what the user sees, how the code works, and what else it affects. Do not justify choices (that is `docs/decisions.md`). Write what a thing is, what it does and what breaks, for a reader about to change the code. If a flow needs paragraphs to explain, simplify the code first, then document what is left. Do not write change summaries (git is the changelog). Never restate a fact that code declares; name the constant or link the file. `docs:check` fails on a doc path that does not exist.
- **Roadmap.** Planned work lives only in `ROADMAP.md`, in three lists (Now max 3, Next max 7, Later max 12) plus *Not doing*. Follow the rules at the top of that file. When you ship an item, delete it from the file in the same commit. Never add a done list, dates or history.
- **Close the gaps before review.** For each new setting or flow, settle: unset, empty, service down (optional means off, not crash), and does the doc match the code.
- **Statuses move through tables.** A status that changes over time gets one move table in `packages/core/src/transitions.ts`; services call `assertMove` before writing.
- **Auth is structural.** Routes exist only under `/public`, `/me`, `/staff` (MODERATOR), `/admin` (ADMIN); gates
  live on the tier router (`tiers.test.ts` enforces). One global role, no permissions per city
  (decisions 0008) — don't reintroduce them. Business rules go in `packages/core`, never in handlers.
- **Intentional CRUD.** Every operation is a row in the matrix in `docs/api.md`; add the row with the endpoint. No raw
  SQL endpoints, no bulk deletes; deleting a city moves its places to the cities that cover them, and returns 409 when one has none; orphans are prevented by FK `onDelete`.
- **Modular by default.** Every outside service (storage, auth, email, map tiles, backups, hosting) sits behind
  a typed interface in its own package or file. Callers import the interface, never a vendor. To add a vendor:
  write one file in `providers/`, add one `case` in the factory, add its variables to `packages/config/src/spec.ts`.
  To change the interface, change the type first: the compiler then lists every provider and caller to update.
  A change of stack must never need an edit in every caller. If it does, the seam is wrong: fix the seam.
- **Degrade, do not crash.** When an outside service is down, the app keeps working with less. Photos missing:
  show the category tile. Storage down: uploads return a clear 503 message. Never let one vendor outage break a page.
- **Seams stay clean.** Vendor SDKs (Clerk, aws4fetch…) are imported only inside `providers/` folders.
- **Web data flow.** SvelteKit `load` → Hono RPC client (`unwrap()`); never `+page.server.ts` or form actions
  (absent in the Capacitor build). Authed areas set `ssr = false`. Repeated Tailwind → a `$ui` component.
- **Done means:** `bun run check` passes (docs:check + typecheck incl. web svelte-check + lint + tests),
  `BUILD_TARGET=node bun run --cwd apps/web build` succeeds (CI runs both), and `bun run e2e` if the suggest/review
  flow or the web shell changed. Follow the change map in `docs/development.md` (Before you commit). The module list is generated in `docs/architecture.md`.
- Files stay under ~300 lines; commit messages are one imperative line; no attribution trailers.
