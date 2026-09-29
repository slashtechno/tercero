# ADR-0002: Clerk behind an auth seam
**Status:** accepted 2026-09-29

**Context.** Fast to ship with Clerk, but the owner wants to be able to move to better-auth or similar.

**Decision.** `packages/auth` defines `AuthProvider`; Clerk and a `dev` header provider implement it. Users have internal ids; the only vendor link is `(authProvider, authSubject)`. The web wraps the vendor SDK in a `session` store and `providers/*Bridge` components.

**Consequences.** Adding a provider = one server file, one web bridge, one factory case, plus a subject backfill. Nothing else changes. Cost: we cannot use Clerk-specific organization features without breaking the seam (community roles live in our DB instead).
