# ADR-0005: SSR for public pages, client-only for authenticated areas
**Status:** accepted 2026-09-29

**Decision.** Public discovery pages render on the server (SEO). `/me`, `/staff`, `/admin`, `/sign-in` set `ssr = false`. No `+page.server.ts` or form actions anywhere. The Capacitor target sets `ssr = false` globally via adapter-static.

**Why.** The SSR path never needs a user token, so one set of route files works on Vercel, in Docker and inside the native shell.

**Consequences.** Authenticated pages show a spinner on first paint; acceptable for an app-like surface.
