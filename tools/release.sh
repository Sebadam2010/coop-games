#!/bin/bash
# One step from finished work to the live site, with a short answer. Run it in the background; it takes 5 to 15 minutes, more when others are before you.
#   bash tools/release.sh <game> "what is new" [more paths, e.g. index.html assets/thumb-x.jpg]
#   CHECK=1 bash tools/release.sh <game> ...     tests only, publishes nothing
#   SKIP="party-tools roof-dev" ...              things in the game's folder that stay at home
# Queue: first come, first served, two releases test at a time, each in a copy of its own (../_try/<game>). What was copied at the start is what goes out.
# Tests: every line of games/<game>/checks.txt (a script and its arguments, 3 at a time), then load, refresh of either player, rejoin and the bar in two
# real pages. Only then it takes ../_publish.lock, for the push alone, and plays the public copy. Logs: shots/release/<game>/
# of the main page only this game's own card goes out: other chats have theirs in the same file, not yet published
page() { case " $files " in *" index.html "*) git show "$1:index.html" > $O/page.tmp && node tools/card.mjs $O/page.tmp "$P/index.html" "$g" > $O/page2.tmp && [ -s $O/page2.tmp ] && cp $O/page2.tmp "$P/index.html";; esac; }
main() {
cd "$(dirname "$0")/.." || exit 1; g=$1; msg=$2; shift 2; files="$*"; [ -d "games/$g" ] && [ -n "$msg" ] || { echo "usage: release.sh <game> \"message\" [paths]"; exit 1; }
Q=../_queue; mkdir -p $Q ../_try; me=$Q/$(date +%s%N)-$$-$g; for t in $Q/*-"$g"; do [ -e "$t" ] && p=${t%-"$g"} && kill -0 "${p##*-}" 2>/dev/null && { echo "NOT PUBLISHED: a release of $g is already waiting or running"; exit 1; }; done
L=../_publish.lock; mine=; : > $me; trap 'rm -f $me; [ -n "$mine" ] && rmdir $L 2>/dev/null' EXIT
for i in $(seq 1 4320); do n=0; for t in $Q/*; do [ -e "$t" ] || continue; b=${t##*/}; b=${b#*-}; kill -0 "${b%%-*}" 2>/dev/null || { rm -f "$t"; continue; }; [ "$t" = "$me" ] && break; n=$((n+1)); done; [ $n -lt ${RELEASES:-2} ] && break; [ $i = 4320 ] && { echo "NOT PUBLISHED: waited 6 hours"; exit 1; }; sleep 5; done
O=$PWD/shots/release/$g; mkdir -p $O; rm -f $O/*.txt; P=../_try/$g; git fetch -q; B=$(git rev-parse origin/main)
if [ -z "$(git status --short -- "games/$g" "$@")" ]; then echo "nothing new to publish in games/$g"; exit 0; fi
rm -rf "$P"; mkdir -p "$P"; git archive "$B" | tar x -C "$P" || exit 1
for f in "games/$g" "$@"; do rm -rf "$P/$f"; mkdir -p "$(dirname "$P/$f")"; cp -r "$f" "$P/$f" || exit 1; done; page "$B" || exit 1; for s in $SKIP; do rm -rf "$P/games/$g/$s"; done
export DUO_FIRST=1; if command -v cygpath > /dev/null; then export SERVE_DIR="$(cygpath -w "$(cd $P && pwd)")"; else export SERVE_DIR="$(cd $P && pwd)"; fi
n=0; one() { # browser tests start here (the copy has no node_modules) and play the copy through SERVE_DIR; the others run inside the copy
  if grep -q "duo.mjs" "games/$g/${2%% *}"; then timeout 1500 node "games/$g/"$2 > "$O/check$1.txt" 2>&1; else ( cd "$P/games/$g" && timeout 600 node $2 > "$O/check$1.txt" 2>&1 ); fi || echo "$2" >> $O/failed.txt; }
if [ -f games/$g/checks.txt ]; then while IFS= read -r line || [ -n "$line" ]; do line=${line%$'\r'}; [ -z "$line" ] || [ "${line#\#}" != "$line" ] && continue; n=$((n+1)); one $n "$line" < /dev/null & [ $((n % 3)) = 0 ] && wait; done < "$P/games/$g/checks.txt"; wait; fi
for t in load hostrefresh rejoin bar; do timeout 1200 node tools/test-$t.mjs $g > $O/$t.txt 2>&1 || echo "test-$t" >> $O/failed.txt; done
grep -q "HOST REFRESH OK" $O/hostrefresh.txt || echo "host refresh" >> $O/failed.txt; grep -q "REJOIN OK" $O/rejoin.txt || echo rejoin >> $O/failed.txt
if [ -s $O/failed.txt ]; then echo "NOT PUBLISHED, failed: $(sort -u $O/failed.txt | tr '\n' ';')"; grep -hE "BAD|FAIL|Error" $O/*.txt | cut -c1-200 | head -8; echo "logs: shots/release/$g/"; exit 1; fi
echo "$n checks and 4 page tests passed"; [ -n "$CHECK" ] && exit 0
unset SERVE_DIR; for i in $(seq 1 3600); do mkdir $L 2>/dev/null && mine=1 && break; sleep 2; done; [ -n "$mine" ] || { echo "NOT PUBLISHED: the publish lock was never free"; exit 1; }
# Others may have published meanwhile. Their part of a shared file (the main page) stays; the same game or the kit changed under the test: test again.
git fetch -q; git diff --quiet "$B" origin/main -- "games/$g" kit vendor || { echo "NOT PUBLISHED: games/$g or the kit changed on the site during the tests. Run it again"; exit 1; }
page origin/main || exit 1; for f in "$@"; do [ "$f" != index.html ] && [ -f "$P/$f" ] && ! git diff --quiet "$B" origin/main -- "$f" && git cat-file -e "$B:$f" 2>/dev/null || continue; case $f in *.html|*.md|*.js|*.mjs|*.css|*.json) ;; *) echo "NOT PUBLISHED: $f changed on the site during the tests"; exit 1;; esac
  git show "$B:$f" | tr -d '\r' > $O/base.tmp; git show "origin/main:$f" | tr -d '\r' > $O/theirs.tmp; tr -d '\r' < "$P/$f" > $O/mine.tmp; git merge-file -p $O/mine.tmp $O/base.tmp $O/theirs.tmp > "$P/$f" || { echo "NOT PUBLISHED: $f was changed by another chat in the same lines. Look at origin/main:$f and run it again"; exit 1; }; done
FROM=$P sh tools/ship.sh take "games/$g" "$@" > $O/files.txt || exit 1; [ -n "$(git -C ../_publish status --short)" ] || { echo "nothing new to publish in games/$g"; exit 0; }
sh tools/ship.sh push "$msg" > $O/push.txt 2>&1 || true; grep -q "^shipped" $O/push.txt || { echo "NOT PUBLISHED, push failed:"; tail -4 $O/push.txt; exit 1; }
W=$(git rev-parse origin/main); rmdir $L 2>/dev/null; mine=
for i in $(seq 1 80); do S=$(gh api 'repos/{owner}/{repo}/pages/builds/latest' --jq '.status+" "+.commit' 2>/dev/null); [ "${S%% *}" = built ] && git merge-base --is-ancestor "$W" "${S#* }" 2>/dev/null && break; git fetch -q; sleep 6; done
(timeout 900 node tools/test-hostrefresh.mjs $g live > $O/live1.txt 2>&1 & timeout 900 node tools/test-live.mjs $g > $O/live2.txt 2>&1 & timeout 900 node tools/test-menu.mjs > $O/live3.txt 2>&1 & wait)
if grep -q "HOST REFRESH OK" $O/live1.txt && grep -q "LIVE OK" $O/live2.txt && grep -q "no errors" $O/live3.txt; then echo "LIVE and checked: $(git log --oneline -1 $W)"; else echo "PUSHED, but the live check is not clean (site: $S)"; tail -qn2 $O/live?.txt | cut -c1-200; exit 1; fi
}
main "$@"; exit
