## What & why

## Checklist (the change map in README.md)
- [ ] `bun run check` passes (and `bun run e2e` if the suggest/review flow or shell changed)
- [ ] Docs named by the change map are updated, or no doc impact
- [ ] New config → `packages/config/src/spec.ts` + `bun run config:docs`
- [ ] New endpoint → CRUD matrix in `docs/api.md`; schema change → migration
