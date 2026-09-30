#!/usr/bin/env bash
# Regenerates the website's PWA icons (apps/web/static/assets/icons + manifest.webmanifest) from mobile/assets/logo.svg.
# @capacitor/assets writes PWA icons into a `public/` folder; SvelteKit's is `static/`, so a temporary link
# bridges the two. Run after changing the logo: `bun run mobile:web-icons`, then commit the result.
set -euo pipefail
cd "$(dirname "$0")/../../apps/web"
mkdir -p static/assets   # the tool puts icons in <web root>/assets/icons only if assets/ exists
ln -sfn static public
trap 'rm -f public' EXIT
bunx @capacitor/assets@3 generate --pwa --assetPath ../../mobile/assets \
	--iconBackgroundColor '#2f6f5e' --iconBackgroundColorDark '#2f6f5e' \
	--splashBackgroundColor '#2f6f5e' --splashBackgroundColorDark '#2f6f5e'
