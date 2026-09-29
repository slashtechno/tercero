#!/usr/bin/env bash
# Recreates mobile/ios and mobile/android from scratch, then applies native.yaml (Trapeze) and the icons/splash
# in assets/ (@capacitor/assets). The native folders are generated output (git-ignored), like a build directory.
# Usage (from the repo root): bun run mobile:prepare [ios|android]   (default: both)
set -euo pipefail
cd "$(dirname "$0")/.."
platforms=${1:-"ios android"}
for p in $platforms; do
	rm -rf "$p"
	bunx cap add "$p"
done
flags=""
for p in $platforms; do flags="$flags --$p"; done
bunx trapeze run native.yaml -y $flags
# "Easy mode": one assets/logo.svg (white mark) on the brand green for icons and splash.
bunx @capacitor/assets@3 generate $flags \
	--iconBackgroundColor '#2f6f5e' --iconBackgroundColorDark '#2f6f5e' \
	--splashBackgroundColor '#2f6f5e' --splashBackgroundColorDark '#2f6f5e'
bunx cap sync $platforms
