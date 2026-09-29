# Feature: communities

**Owns:** `apps/api/src/features/communities`, `apps/web/src/routes/c/[community]`, `routes/staff`, `routes/admin`.

A community is a **geographic scope** (center + radius) with its own places, review queue and staff.

| Aspect | Where |
|---|---|
| Create / delete | admin (`/admin/communities`); delete refused while places exist |
| Edit, members | community admin (`/staff/communities/:id`, `/members`) |
| Remember last visited | `features/communities/store.ts` (localStorage) |
| Roles | see [../authz.md](../authz.md) |

Not yet built (planned slots): a members-management page in the staff area (API exists), auto-detecting the
nearest community from geolocation, per-community settings (e.g. custom tags).
