#!/bin/bash
# One step from finished work to the live site, with a short answer. Run it in the background; it takes 5 to 15 minutes.
#   bash tools/release.sh <game> "what is new" [more paths, e.g. index.html assets/thumb-x.jpg]
#   CHECK=1 bash tools/release.sh <game> ...     tests only, publishes nothing
#   SKIP="party-tools roof-dev" ...              things in the game's folder that stay at home
# Tests a clean copy (../_publish): every line of games/<game>/checks.txt (a script and its arguments, 3 at a time), then load, refresh of
# either player, rejoin and the bar in two real pages. Publishes only if all pass, then plays the public copy. Logs: shots/release/<game>/
cd "$(dirname "$0")/.." || exit 1; g=$1; msg=$2; shift 2; [ -d "games/$g" ] && [ -n "$msg" ] || { echo "usage: release.sh <game> \"message\" [paths]"; exit 1; }
L=../_publish.lock; for i in $(seq 1 240); do mkdir $L 2>/dev/null && break; [ -n "$(find $L -maxdepth 0 -mmin +40 2>/dev/null)" ] && rmdir $L 2>/dev/null && continue; [ $i = 240 ] && { echo "NOT PUBLISHED: another chat has been publishing for 40 minutes"; exit 1; }; sleep 10; done; trap 'rmdir $L 2>/dev/null' EXIT
O=$PWD/shots/release/$g; mkdir -p $O; rm -f $O/*.txt; P=../_publish; sh tools/ship.sh take "games/$g" "$@" > $O/files.txt || exit 1; for s in $SKIP; do rm -rf "$P/games/$g/$s"; done
if [ -z "$(git -C $P status --short)" ]; then echo "nothing new to publish in games/$g"; exit 0; fi
export DUO_FIRST=1; if command -v cygpath > /dev/null; then export SERVE_DIR="$(cygpath -w "$(cd $P && pwd)")"; else export SERVE_DIR="$(cd $P && pwd)"; fi
n=0; one() { # browser tests start here (the copy has no node_modules) and play the copy through SERVE_DIR; the others run inside the copy
  if grep -q "duo.mjs" "games/$g/${2%% *}"; then timeout 900 node "games/$g/"$2 > "$O/check$1.txt" 2>&1; else ( cd "$P/games/$g" && timeout 400 node $2 > "$O/check$1.txt" 2>&1 ); fi || echo "$2" >> $O/failed.txt; }
if [ -f games/$g/checks.txt ]; then while IFS= read -r line || [ -n "$line" ]; do line=${line%$'\r'}; [ -z "$line" ] || [ "${line#\#}" != "$line" ] && continue; n=$((n+1)); one $n "$line" < /dev/null & [ $((n % 3)) = 0 ] && wait; done < games/$g/checks.txt; wait; fi
for t in load hostrefresh rejoin bar; do timeout 560 node tools/test-$t.mjs $g > $O/$t.txt 2>&1 || echo "test-$t" >> $O/failed.txt; done
grep -q "HOST REFRESH OK" $O/hostrefresh.txt || echo "host refresh" >> $O/failed.txt; grep -q "REJOIN OK" $O/rejoin.txt || echo rejoin >> $O/failed.txt
if [ -s $O/failed.txt ]; then echo "NOT PUBLISHED, failed: $(sort -u $O/failed.txt | tr '\n' ';')"; grep -hE "BAD|FAIL|Error" $O/*.txt | cut -c1-200 | head -8; echo "logs: shots/release/$g/"; exit 1; fi
echo "$n checks and 4 page tests passed"; [ -n "$CHECK" ] && exit 0
unset SERVE_DIR; sh tools/ship.sh push "$msg" > $O/push.txt 2>&1 || true; grep -q "^shipped" $O/push.txt || { echo "NOT PUBLISHED, push failed:"; tail -4 $O/push.txt; exit 1; }
W=$(git rev-parse origin/main); for i in $(seq 1 60); do S=$(gh api 'repos/{owner}/{repo}/pages/builds/latest' --jq '.status+" "+.commit' 2>/dev/null); [ "$S" = "built $W" ] && break; sleep 6; done
(timeout 400 node tools/test-hostrefresh.mjs $g live > $O/live1.txt 2>&1 & timeout 400 node tools/test-live.mjs $g > $O/live2.txt 2>&1 & timeout 400 node tools/test-menu.mjs > $O/live3.txt 2>&1 & wait)
if [ "$S" = "built $W" ] && grep -q "HOST REFRESH OK" $O/live1.txt && grep -q "LIVE OK" $O/live2.txt && grep -q "no errors" $O/live3.txt; then echo "LIVE and checked: $(git log --oneline -1 origin/main)"; else echo "PUSHED, but the live check is not clean (site: $S)"; tail -qn2 $O/live?.txt | cut -c1-200; exit 1; fi
