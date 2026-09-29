# ADR-0006: Community-scoped roles from day one
**Status:** accepted 2026-09-29 (owner: "upfront complexity beats long-term complexity")

**Decision.** Two role axes: `User.globalRole` (MEMBER/ADMIN) and `CommunityMembership.role` (MEMBER/MODERATOR/ADMIN). Staff routes are mounted under `/staff/communities/:communityId` so scope is explicit in the URL and enforced by `requireCan`.

**Consequences.** Slightly more schema and policy surface now; no re-architecture when a second city gets its own moderators.
