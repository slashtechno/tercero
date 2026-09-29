# API

**Owns:** `apps/api/src/tiers/*`, `apps/api/src/features/*`, `apps/api/src/http/*`, `apps/api/src/middleware/*`.
Route list: `bun run api:routes` (generated; not repeated here).

## Tiers (the only four prefixes that exist)

| Prefix | Gate (applied on the tier router) | Who |
|---|---|---|
| `/public` | none; `principal` may be present for personalization | anyone |
| `/me` | `requireAuth` | signed-in users; ownership checked inline with `assertCan` |
| `/staff/communities/:communityId/…` | `requireAuth` + per-route `requireCan(action)` reading `:communityId` | community moderators/admins |
| `/admin` | `requireAuth` + `requireGlobalAdmin` | the owner |

`apps/api/src/tiers.test.ts` fails if a route is outside a tier or a staff route lacks `:communityId`.

## CRUD matrix (intentional; extend deliberately)

| Entity | Create | Read | Update | Delete |
|---|---|---|---|---|
| Community | admin | public | community admin (`community:edit`) | admin; 409 while it has places |
| Membership | community admin (`PUT /members`) | community admin; `GET /members/search?q=` returns id/name/email of matching users | same (role change = upsert) | community admin |
| Category / Tag | admin (upsert by slug) | public | admin (upsert) | admin; 409 while in use |
| Place | **only via approved NEW_PLACE suggestion** | public (published); staff (all statuses) | staff PATCH (`place:edit`), status (`place:archive`) | admin hard delete only (cascades, removes storage objects) |
| PlaceImage | member upload → `PENDING` | public (approved) | staff approve/reject/reorder | uploader while pending; staff any |
| Suggestion | member | own; staff per community | staff review (approve applies payload); member withdraw while pending | never (audit trail; cascades with place) |
| Favorite | member | self | – | member |
| User | on first authenticated request (upsert by subject) | self (`/me`); admin list | self profile; admin global role | soft via auth webhook |
| TriageResult | `tools/triage` (direct DB) | embedded in staff suggestion views | re-run overwrites | cascades |

Deliberately **not** exposed: raw queries, bulk deletes, editing another user's profile, changing a suggestion's
payload after submission (reject and resubmit instead).

## Conventions
- Validation: `validate(target, zodSchema)` from `http/validate.ts`; schemas live in `@tercero/shared`.
- Parent-router params: `param(c, 'communityId')` (asserts) instead of `c.req.param()`.
- **Scope rule:** any id a staff route accepts (path *or* body) must be checked against `:communityId` before use — load the resource and 404 if it belongs elsewhere (see `inCommunity` helpers). `requireCan` proves the caller may act in that community; it cannot know which resource they named.
- Errors: throw `DomainError` from core or `HTTPException` from handlers; never hand-build error JSON.
- Responses: return DB rows through `serializePlace`/`serializeImage` so storage keys become URLs.
- Uploads: multipart through the API (`bodyLimit` ≈ 3 MB); see [features/images.md](features/images.md).
- Rate limiting: none in-app; rely on the platform (Vercel Firewall / reverse proxy). Revisit if abuse appears.

## Error envelope
`{ "error": { "code": "VALIDATION" | "UNAUTHORIZED" | "FORBIDDEN" | "NOT_FOUND" | "CONFLICT" | "IN_USE" | "INVALID" | "INTERNAL", "message": string, "details"?: unknown } }`
