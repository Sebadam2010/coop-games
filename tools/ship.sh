#!/bin/sh
# Ship chosen paths only, tested first, while others keep working in this folder.
# sh tools/ship.sh take <path...>    copies them into ../_publish (a clean copy of the live version); then test with SERVE_DIR=../_publish node tools/test-....mjs <game>
# sh tools/ship.sh push "message"    checks for secrets, commits that copy, pushes it, and moves this folder's history along without touching its files
cd "$(dirname "$0")/.." || exit 1; P=../_publish; what=$1; shift
if [ "$what" = take ]; then git -C $P reset -q --hard "$(git rev-parse origin/main)" && git -C $P clean -fdq; for f in "$@"; do if [ -d "${FROM:-.}/$f" ]; then mkdir -p "$P/$f"; rm -rf "$P/$f"; mkdir -p "$(dirname "$P/$f")"; cp -r "${FROM:-.}/$f" "$P/$f"; else mkdir -p "$(dirname "$P/$f")"; cp "${FROM:-.}/$f" "$P/$f"; fi; done; git -C $P status --short | head -60; fi
if [ "$what" = push ]; then node tools/check-public.mjs || exit 1; git -C $P add -A && git -C $P commit -qm "$1" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>" && git -C $P push -q origin HEAD:main && git fetch -q origin && git reset -q --mixed origin/main && echo "shipped $(git log --oneline -1)"; fi
