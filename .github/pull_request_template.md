## What & why

## Checklist (the change map in docs/development.md)
- [ ] `bun run check` passes (and `bun run e2e` if the suggest/review flow or shell changed)
- [ ] Docs named by the change map are updated, or no doc impact
- [ ] New config / role change → `spec.ts` or `roleInfo`, then `bun run docs:generate`
- [ ] New endpoint → CRUD matrix in `docs/api.md`; schema change → migration
