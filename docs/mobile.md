# Mobile (Capacitor)

**Owns:** `mobile/`, `BUILD_TARGET=capacitor` in `apps/web/svelte.config.js`, `$lib/platform`.

The native app is the same SvelteKit code built as a static SPA and wrapped by Capacitor. Nothing is
mobile-specific except `platform/index.ts` helpers and safe-area CSS.

| Step | Command |
|---|---|
| Build the web bundle for the shell | `PUBLIC_BUILD_TARGET=capacitor PUBLIC_API_BASE_URL=https://api.example.com bun run mobile:build` |
| Generate native projects (once) | `bun run --cwd mobile add:ios` / `add:android` (needs Xcode / Android Studio) |
| Sync web build into native projects | `bun run mobile:sync` |
| Run | `bun run --cwd mobile run:ios` / `open:ios` |

Rules that keep this working:
- No `+page.server.ts` / form actions; all data via the RPC client. Authed areas are `ssr=false` anyway.
- API must allow Capacitor origins (already in `middleware/cors.ts`).
- Auth: Clerk runs inside the webview with the publishable key. Email/password and magic links work as-is;
  OAuth providers need a custom URL scheme redirect — set that up in the Clerk dashboard before enabling them.
- Native folders are git-ignored until you choose to commit them (remove the lines in `.gitignore`).
