#!/bin/sh
# Check for secrets, commit everything and push. sh tools/save.sh "message"
cd "$(dirname "$0")/.." || exit 1
node tools/check-public.mjs || { echo "NOT SAVED: fix the above first"; exit 1; }
git add -A 2>/dev/null
git diff --cached --quiet || git commit -qm "${1:-Work in progress}" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
git push -q origin main && echo "saved $(git log --oneline -1)"
