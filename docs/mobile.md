# Mobile app

The iOS and Android app is the website in a native shell (Capacitor). There is no separate mobile code. Build it with
the GitHub workflow, or locally if you have Xcode or the Android toolchain. Nobody edits Xcode or Android Studio files.

**How it works.** There is no separate mobile codebase. `bun run mobile:build` compiles the SvelteKit app into
plain HTML/JS (`apps/web/build-capacitor`). Capacitor wraps that folder in a native shell: an Xcode project (iOS)
or a Gradle project (Android). Its only screen is a full-size web view. The web view loads the bundle from disk
and calls your API over HTTPS. "Compiling the app" has three steps. Build the web bundle. `cap sync` copies it into
the native project. The native toolchain then compiles the shell.

| Platform | Toolchain | What you get | How to install it |
|---|---|---|---|
| Android | Java 21 + Android SDK (Gradle) | `app-debug.apk`, signed with a throwaway debug key | copy to the phone, allow "unknown sources", tap it |
| iOS | Xcode on macOS | unsigned `.ipa` (a zip of `App.app`) | Apple only runs signed apps: a sideloader (iLoader, AltStore, Sideloadly) signs it with **your** Apple ID. Free Apple IDs: app expires after 7 days, ≤ 3 apps; a $99/yr developer account removes that |

**The GitHub workflow does all of it** (`.github/workflows/mobile.yml`): *Actions → mobile → Run workflow*. Enter
the API URL and website origin (share links use it), then download the two artifacts. The workflow also runs on
`v*` tags.

Local, if you have the tools: run `PUBLIC_API_BASE_URL=https://… bun run mobile:prepare` (or `… mobile:prepare ios`).
Then run `bun run --cwd mobile open:ios` / `open:android` and press Run. After web-only changes, run
`bun run mobile:sync`.

**You never edit Xcode or Android Studio files.** `mobile:prepare` generates `mobile/ios` and `mobile/android`
(git-ignored). It deletes and recreates them (`mobile/scripts/prepare.sh`):

| Step | Tool (Capacitor's recommended one) | Configured in |
|---|---|---|
| Create the native projects | `cap add` | `mobile/capacitor.config.ts` (app id, name, splash fallback) |
| Permission prompts, `tercero://` link scheme | [Trapeze](https://trapeze.dev) | `mobile/native.yaml` |
| App icon + splash, every size | [`@capacitor/assets`](https://github.com/ionic-team/capacitor-assets) "easy mode" | `mobile/assets/logo.svg` + brand color |
| Copy the web bundle + plugins in | `cap sync` | — |

Native plugins (app/back button + links, status-bar, splash-screen, share, geolocation, filesystem) are listed in both
`mobile/package.json` and `apps/web/package.json`. Use them only through `apps/web/src/lib/platform`. They have
web implementations too, so the same call works in the browser. To add a plugin: `bun add` it in both packages,
use it from `$lib/platform`, and put its permission in `native.yaml`.

Changed the logo? `bun run pwa:icons` regenerates the website's PWA icons and the picture for shared links (`@vite-pwa/assets-generator`, config in `apps/web/pwa-assets.config.ts`; commit the PNGs in `apps/web/static`).
Every `mobile:prepare` regenerates the native icons.

**PWA / offline.** The website is installable. The manifest is a route (`routes/manifest.webmanifest`, built from
`brand.ts`), and it starts at `/c`, the last city (see *Opening the app* in [places](places.md)). The *Install* tab opens the
browser's own install dialog (`lib/platform/install.svelte.ts`). Safari, and Firefox on Android, have none: there it shows the steps from
`install-steps.ts`, and on an iPhone or iPad these always start with Safari. The tab is left out where the browser cannot install the site, and in the installed app.
When a browser changes its menus, change `install-steps.ts`.
The page itself cannot be pinch-zoomed, so it feels like an app (the viewport tag and a `gesturestart` script in `app.html`, plus `touch-action` in `app.css`); the map still pinches, and system zoom still works. The app also
registers SvelteKit's service worker (`apps/web/src/service-worker.ts`) for the app shell. Offline, it opens pages this browser has loaded before, and the app always starts, because `/c` is saved with it. The native build skips
the service worker; its files are on the device. The app keeps viewed public API responses in localStorage
(`$lib/api/offline-cache.ts`). It shows an offline banner when the network is gone, on web and native alike.
Signing out clears that cache. The service-worker caches are versioned per deploy.

**Not done yet (needs paid accounts):**
- Push notifications: APNs needs the $99/yr Apple program; see [decisions](decisions.md#0011).
- App Store / Play Store releases: signing keys and store listings.
- Universal/app links: `https://` links need a verified domain file.

Keep it working. Do not add `+page.server.ts` or form actions. The API allows Capacitor origins
(`middleware/cors.ts`). Clerk OAuth providers need a custom URL scheme redirect; email/password works as-is.
